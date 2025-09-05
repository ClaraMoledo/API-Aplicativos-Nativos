


# API de Usuários e Tarefas (Node.js, MongoDB, JWT)

## Descrição

API REST para cadastro de usuários, login seguro e gerenciamento de tarefas pessoais, utilizando Node.js, Express, MongoDB (Docker) e autenticação JWT.

---


## Como executar o projeto (recomendado: Docker Compose)

### Pré-requisitos
- Docker e Docker Compose instalados
- Git instalado

### Passos
1. **Clone o repositório:**
  ```bash
  git clone git@github.com:Alvarezgonca/api-rest-express-jwt-mongodb.git
  cd api-rest-express-jwt-mongodb
  ```


2. **Configuração das variáveis de ambiente:**
   - Copie o arquivo de exemplo:
     ```bash
     cp .env.example .env
     ```
   - Edite o arquivo `.env` e defina valores para `JWT_SECRET` e `JWT_REFRESH_SECRET`.

3. **Suba a aplicação (API + MongoDB):**
  ```bash
  docker compose up -d --build
  ```


4. Acesse a API em: http://localhost:3000

---


## Estrutura dos arquivos
- `index.js` — código principal da aplicação
- `Dockerfile` — imagem Node.js customizada
- `docker-compose.yml` — orquestração Node + MongoDB
- `.env.example` — modelo de variáveis de ambiente
- `.env` — variáveis reais (NÃO versionar)
- `.dockerignore`/`.gitignore` — ignora arquivos desnecessários
- `data/` — dados persistentes do MongoDB

---


## Testando a API

Você pode testar as rotas usando Insomnia, Postman ou curl.



### Cadastro de usuário
**POST /auth/cadastro**
URL: http://localhost:3000/auth/cadastro
Body (JSON):
```json
{
  "nome": "Nome da Pessoa",
  "email": "exemplo@email.com",
  "senha": "minhaSenha"
}
```
Resposta esperada:
```json
{
  "mensagem": "Cadastro realizado com sucesso"
}
```



### Login
**POST /auth/login**
URL: http://localhost:3000/auth/login
Body (JSON):
```json
{
  "email": "exemplo@email.com",
  "senha": "minhaSenha"
}
```
Resposta esperada:
```json
{
  "tokenAcesso": "...",
  "tokenAtualizacao": "...",
  "usuario": {
    "_id": "...",
    "nome": "Nome da Pessoa",
    "email": "exemplo@email.com"
  }
}
```




### Atualizar Token
**POST /auth/atualizar**
URL: http://localhost:3000/auth/atualizar
Body (JSON):
```json
{
  "tokenAtualizacao": "..."
}
```
Resposta esperada:
```json
{
  "tokenAcesso": "...",
  "tokenAtualizacao": "..."
}
```



### Dados do usuário autenticado (/perfil)
**GET /perfil**
URL: http://localhost:3000/perfil

No Insomnia/Postman, adicione o header:
```
Authorization: Bearer SEU_TOKEN_ACESSO_AQUI
```
O tokenAcesso é obtido no login. Não envie no body!

Resposta esperada:
```json
{
  "_id": "...",
  "nome": "Nome da Pessoa",
  "email": "exemplo@email.com"
}
```




### Criar tarefa
**POST /tarefas**
URL: http://localhost:3000/tarefas

Header:
```
Authorization: Bearer SEU_TOKEN_ACESSO_AQUI
```
Body (JSON):
```json
{
  "descricao": "Estudar Node.js",
  "concluida": false
}
```
Resposta esperada:
```json
{
  "_id": "...",
  "descricao": "Estudar Node.js",
  "concluida": false,
  "dono": "...",
  "__v": 0
}
```



### Listar tarefas do usuário
**GET /tarefas**
URL: http://localhost:3000/tarefas
Header:
```
Authorization: Bearer SEU_TOKEN_ACESSO_AQUI
```
Resposta esperada:
```json
[
  {
    "_id": "...",
    "descricao": "Estudar Node.js",
    "concluida": false,
    "dono": "...",
    "__v": 0
  }
]
```



### Buscar tarefa específica
**GET /tarefas/:id**
URL: http://localhost:3000/tarefas/ID_DA_TAREFA
Header:
```
Authorization: Bearer SEU_TOKEN_ACESSO_AQUI
```
Resposta esperada:
```json
{
  "_id": "...",
  "descricao": "Estudar Node.js",
  "concluida": false,
  "dono": "...",
  "__v": 0
}
```



### Atualizar tarefa
**PUT /tarefas/:id**
URL: http://localhost:3000/tarefas/ID_DA_TAREFA
Header:
```
Authorization: Bearer SEU_TOKEN_ACESSO_AQUI
```
Body (JSON):
```json
{
  "descricao": "Novo texto",
  "concluida": true
}
```
Resposta esperada:
```json
{
  "_id": "...",
  "descricao": "Novo texto",
  "concluida": true,
  "dono": "...",
  "__v": 0
}
```



### Remover tarefa
**DELETE /tarefas/:id**
URL: http://localhost:3000/tarefas/ID_DA_TAREFA
Header:
```
Authorization: Bearer SEU_TOKEN_ACESSO_AQUI
```
Resposta esperada:
```json
{
  "mensagem": "Tarefa removida com sucesso"
}
```

---



## Como funciona a autenticação JWT?

O middleware checa se o tokenAcesso enviado no header Authorization é válido. Se for, libera o acesso às rotas protegidas (ex: /perfil, /tarefas). Se não for, retorna erro 401. Use sempre o header:
```
Authorization: Bearer SEU_TOKEN_ACESSO_AQUI
```

---


## Observações

- O MongoDB salva os dados na pasta `data/` (criada pelo Docker Compose)
- Para apagar tudo, remova a pasta `data/` ou use `docker compose down -v`
- O cadastro de usuário já salva a senha criptografada
