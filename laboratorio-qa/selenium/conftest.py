"""Configuração compartilhada do pytest: abre e fecha o navegador para cada teste."""
import os
import pytest
from selenium import webdriver


@pytest.fixture
def navegador():
    opcoes = webdriver.ChromeOptions()
    if os.getenv("HEADLESS") == "1":          # HEADLESS=1 roda sem abrir janela (como no CI)
        opcoes.add_argument("--headless=new")
    opcoes.add_argument("--window-size=1280,800")
    opcoes.add_argument("--no-sandbox")
    driver = webdriver.Chrome(options=opcoes)  # o Selenium Manager baixa o driver sozinho
    yield driver
    driver.quit()
