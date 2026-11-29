"""Dependências partilhadas pelos endpoints."""

import asyncio
from typing import Annotated

import httpx
from fastapi import Depends, Header, HTTPException, status

from .config import Settings, get_settings
from .supabase_auth import InvalidToken, User, get_user


# Um só cliente HTTP por processo, reutilizado entre pedidos: assim a ligação (TLS) ao Supabase
# e ao Azure fica aberta e os pedidos seguintes não repetem o aperto de mão (~100-300 ms cada).
# No Vercel, a mesma instância atende vários pedidos seguidos, por isso o ganho é real.
# O cliente pertence ao ciclo de eventos onde foi criado; se este mudar (ex.: testes), cria outro.
class _Partilhado:
    cliente: httpx.AsyncClient | None = None
    ciclo: asyncio.AbstractEventLoop | None = None


async def get_http_client() -> httpx.AsyncClient:
    ciclo = asyncio.get_running_loop()
    cliente = _Partilhado.cliente
    if cliente is None or cliente.is_closed or _Partilhado.ciclo is not ciclo:
        limites = httpx.Limits(
            max_connections=20, max_keepalive_connections=10, keepalive_expiry=60
        )
        cliente = httpx.AsyncClient(limits=limites)
        _Partilhado.cliente = cliente
        _Partilhado.ciclo = ciclo
    return cliente


SettingsDep = Annotated[Settings, Depends(get_settings)]
ClientDep = Annotated[httpx.AsyncClient, Depends(get_http_client)]


def bearer_token(authorization: Annotated[str | None, Header()] = None) -> str:
    token = ""
    if authorization and authorization.lower().startswith("bearer "):
        token = authorization.split(" ", 1)[1].strip()
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="É necessário iniciar sessão.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return token


# Token do psicólogo, passado tal e qual ao Supabase (que o valida e aplica as regras RLS).
Token = Annotated[str, Depends(bearer_token)]


async def current_user(
    settings: SettingsDep,
    client: ClientDep,
    token: Annotated[str, Depends(bearer_token)],
) -> User:
    try:
        return await get_user(client, settings, token)
    except InvalidToken as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=str(exc),
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc


CurrentUser = Annotated[User, Depends(current_user)]
