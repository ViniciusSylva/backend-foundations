"""PAGE OBJECT da vitrine de produtos (inventory) da SauceDemo."""
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC


class ProdutosPage:
    ITENS = (By.CSS_SELECTOR, '[data-test="inventory-item"]')
    SELO_CARRINHO = (By.CSS_SELECTOR, '[data-test="shopping-cart-badge"]')
    ORDENACAO = (By.CSS_SELECTOR, '[data-test="product-sort-container"]')
    PRECOS = (By.CSS_SELECTOR, '[data-test="inventory-item-price"]')

    def __init__(self, driver):
        self.driver = driver
        self.espera = WebDriverWait(driver, 10)

    def esta_aberta(self):
        return self.espera.until(EC.url_contains("/inventory.html"))

    def quantidade_de_itens(self):
        return len(self.espera.until(EC.presence_of_all_elements_located(self.ITENS)))

    def adicionar(self, id_produto):
        self.driver.find_element(By.CSS_SELECTOR, f'[data-test="add-to-cart-{id_produto}"]').click()

    def itens_no_carrinho(self):
        return self.espera.until(EC.visibility_of_element_located(self.SELO_CARRINHO)).text

    def ordenar_por_menor_preco(self):
        from selenium.webdriver.support.ui import Select
        Select(self.driver.find_element(*self.ORDENACAO)).select_by_value("lohi")

    def precos(self):
        return [float(p.text.replace("$", "")) for p in self.driver.find_elements(*self.PRECOS)]
