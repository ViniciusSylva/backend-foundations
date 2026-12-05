# Laboratório QA

Material prático do guia **"Guia Prático de QA — do conceito à prática"** (o PDF que acompanha esta pasta).

Comece pelo capítulo 1 do PDF. Resumo:

```
npm install                 # instala Jest, Cypress e Newman
npx cypress install         # baixa o Cypress (se o npm avisar de "install-scripts")
npm run loja                # sobe a LojaQA v1.0 em http://localhost:3000
```

| Pasta | O que tem |
|---|---|
| lojaqa/v1.0 | O sistema em teste, com defeitos plantados de propósito |
| lojaqa/v1.1 | A versão "corrigida" pelo dev (compare com a 1.0) |
| testes/unitarios | Testes unitários (Jest) |
| testes/integracao | Testes de integração (Jest + API real) |
| postman | Coleções, ambientes e CSV para importar no Postman |
| cypress | Testes E2E e smoke (Cypress) |
| selenium | Testes E2E com Selenium + pytest + Page Object (SauceDemo) |
| robot | Testes em Robot Framework (web + API) |
| performance | Testes de carga e estresse (k6) |
| code-review | Pull Request para revisar |
| modelos | Plano de testes, casos de teste, relatório de bug e A3 em branco |
| gabarito | Respostas dos exercícios |
| .github/workflows | Exemplo de esteira de CI rodando a pirâmide |
