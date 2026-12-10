"""Testes E2E com Selenium + pytest no site público https://www.saucedemo.com

Rodar (dentro da pasta selenium):
    pip install -r requirements.txt
    pytest -v
    HEADLESS=1 pytest -v          (Linux/Mac)   |   $env:HEADLESS="1"; pytest -v   (PowerShell)
"""
from paginas.login_page import LoginPage
from paginas.produtos_page import ProdutosPage


def test_login_valido_abre_a_vitrine(navegador):
    LoginPage(navegador).abrir().entrar("standard_user", "secret_sauce")
    vitrine = ProdutosPage(navegador)
    assert vitrine.esta_aberta()
    assert vitrine.quantidade_de_itens() == 6


def test_usuario_bloqueado_ve_mensagem(navegador):
    login = LoginPage(navegador).abrir()
    login.entrar("locked_out_user", "secret_sauce")
    assert "locked out" in login.mensagem_de_erro()


def test_senha_errada_ve_mensagem(navegador):
    login = LoginPage(navegador).abrir()
    login.entrar("standard_user", "senha_errada")
    assert "do not match" in login.mensagem_de_erro()


def test_adicionar_dois_itens_ao_carrinho(navegador):
    LoginPage(navegador).abrir().entrar("standard_user", "secret_sauce")
    vitrine = ProdutosPage(navegador)
    vitrine.adicionar("sauce-labs-backpack")
    vitrine.adicionar("sauce-labs-bike-light")
    assert vitrine.itens_no_carrinho() == "2"


def test_ordenar_por_menor_preco(navegador):
    LoginPage(navegador).abrir().entrar("standard_user", "secret_sauce")
    vitrine = ProdutosPage(navegador)
    vitrine.esta_aberta()
    vitrine.ordenar_por_menor_preco()
    precos = vitrine.precos()
    assert precos == sorted(precos)


def test_problem_user_ve_imagens_trocadas(navegador):
    """O problem_user tem DEFEITOS DE VERDADE plantados pelo site: todas as fotos são a mesma.
    Este teste FALHA de propósito — ele prova o defeito (vide capítulo de gestão de defeitos)."""
    from selenium.webdriver.common.by import By
    LoginPage(navegador).abrir().entrar("problem_user", "secret_sauce")
    ProdutosPage(navegador).esta_aberta()
    imagens = {img.get_attribute("src") for img in navegador.find_elements(By.CSS_SELECTOR, ".inventory_item_img img")}
    assert len(imagens) == 6, f"Esperava 6 fotos diferentes, vieram {len(imagens)}: {imagens}"
