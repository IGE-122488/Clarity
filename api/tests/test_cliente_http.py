"""O cliente HTTP é partilhado entre pedidos (ligação ao Supabase reutilizada) — passo 15."""

import asyncio

from app.deps import get_http_client


def test_mesmo_cliente_entre_pedidos_no_mesmo_ciclo():
    async def dois_pedidos():
        return await get_http_client(), await get_http_client()

    primeiro, segundo = asyncio.run(dois_pedidos())
    assert primeiro is segundo


def test_ciclo_novo_cria_cliente_novo():
    # Um cliente httpx não pode ser usado noutro ciclo de eventos (ex.: entre testes).
    primeiro = asyncio.run(get_http_client())
    segundo = asyncio.run(get_http_client())
    assert primeiro is not segundo


def test_cliente_fechado_e_substituido():
    async def fechar_e_pedir():
        cliente = await get_http_client()
        await cliente.aclose()
        return cliente, await get_http_client()

    fechado, novo = asyncio.run(fechar_e_pedir())
    assert fechado.is_closed
    assert novo is not fechado
