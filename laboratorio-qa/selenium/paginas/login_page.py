"""PAGE OBJECT da tela de login da SauceDemo.

O teste fala "faça login"; só esta classe sabe QUAIS elementos da tela usar.
Se um seletor mudar, corrige-se aqui, num lugar só.
"""
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC


class LoginPage:
    URL = "https://www.saucedemo.com/"
    USUARIO = (By.CSS_SELECTOR, '[data-test="username"]')
    SENHA = (By.CSS_SELECTOR, '[data-test="password"]')
    BOTAO_ENTRAR = (By.CSS_SELECTOR, '[data-test="login-button"]')
    MENSAGEM_ERRO = (By.CSS_SELECTOR, '[data-test="error"]')

    def __init__(self, driver):
        self.driver = driver
        self.espera = WebDriverWait(driver, 10)   # espera EXPLÍCITA de até 10 s

    def abrir(self):
        self.driver.get(self.URL)
        return self

    def entrar(self, usuario, senha):
        self.espera.until(EC.visibility_of_element_located(self.USUARIO)).send_keys(usuario)
        self.driver.find_element(*self.SENHA).send_keys(senha)
        self.driver.find_element(*self.BOTAO_ENTRAR).click()

    def mensagem_de_erro(self):
        return self.espera.until(EC.visibility_of_element_located(self.MENSAGEM_ERRO)).text
