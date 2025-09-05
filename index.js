
// =========================
// Imports e configuração
// =========================

require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const servidor = express();
servidor.use(express.json());

// Conexão com o banco MongoDB
mongoose.connect('mongodb://mongo:27017/api');

// Segredos JWT
const SEGREDO_JWT = process.env.JWT_SECRET;
const SEGREDO_REFRESH = process.env.JWT_REFRESH_SECRET;

// =========================
// Modelos
// =========================
const usuarioSchema = new mongoose.Schema({
  nome: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  senha: { type: String, required: true }
});
const Usuario = mongoose.model('Usuario', usuarioSchema);

const tarefaSchema = new mongoose.Schema({
  descricao: { type: String, required: true },
  concluida: { type: Boolean, default: false },
  dono: { type: mongoose.Schema.Types.ObjectId, ref: 'Usuario', required: true }
});
const Tarefa = mongoose.model('Tarefa', tarefaSchema);

// =========================
// Middlewares
// =========================
function checarToken(req, res, next) {
  const cabecalho = req.headers.authorization;
  if (!cabecalho || !cabecalho.startsWith('Bearer ')) {
    return res.status(401).json({ erro: 'Token ausente' });
  }
  const token = cabecalho.split(' ')[1];
  try {
    const dados = jwt.verify(token, SEGREDO_JWT);
    req.usuario = dados;
    next();
  } catch (erro) {
    return res.status(401).json({ erro: 'Token inválido ou expirado' });
  }
}

// =========================
// Rotas de autenticação
// =========================

// Registro de novo usuário
servidor.post('/auth/cadastro', async (req, res) => {
  const { nome, email, senha } = req.body;
  if (!nome || !email || !senha) {
    return res.status(400).json({ erro: 'Informe nome, email e senha' });
  }
  try {
    const jaExiste = await Usuario.findOne({ email });
    if (jaExiste) {
      return res.status(400).json({ erro: 'Email já cadastrado' });
    }
    const senhaHash = await bcrypt.hash(senha, 10);
    const novoUsuario = new Usuario({ nome, email, senha: senhaHash });
    await novoUsuario.save();
    res.status(201).json({ mensagem: 'Cadastro realizado com sucesso' });
  } catch (erro) {
    res.status(500).json({ erro: 'Erro ao cadastrar usuário' });
  }
});

// Login do usuário
servidor.post('/auth/login', async (req, res) => {
  const { email, senha } = req.body;
  if (!email || !senha) {
    return res.status(400).json({ erro: 'Preencha email e senha' });
  }
  try {
    const usuario = await Usuario.findOne({ email });
    if (!usuario) {
      return res.status(400).json({ erro: 'Usuário não localizado' });
    }
    const confere = await bcrypt.compare(senha, usuario.senha);
    if (!confere) {
      return res.status(400).json({ erro: 'Senha inválida' });
    }
    // Gera tokens
    const tokenAcesso = jwt.sign(
      { usuarioId: usuario._id, email: usuario.email },
      SEGREDO_JWT,
      { expiresIn: '15m' }
    );
    const tokenAtualizacao = jwt.sign(
      { usuarioId: usuario._id, email: usuario.email },
      SEGREDO_REFRESH,
      { expiresIn: '7d' }
    );
    res.json({
      tokenAcesso,
      tokenAtualizacao,
      usuario: { _id: usuario._id, nome: usuario.nome, email: usuario.email }
    });
  } catch (erro) {
    res.status(500).json({ erro: 'Erro ao realizar login' });
  }
});

// Gera novo accessToken a partir do refreshToken
servidor.post('/auth/atualizar', async (req, res) => {
  const { tokenAtualizacao } = req.body;
  if (!tokenAtualizacao) {
    return res.status(400).json({ erro: 'Token de atualização não enviado' });
  }
  try {
    const dados = jwt.verify(tokenAtualizacao, SEGREDO_REFRESH);
    const novoTokenAcesso = jwt.sign(
      { usuarioId: dados.usuarioId, email: dados.email },
      SEGREDO_JWT,
      { expiresIn: '15m' }
    );
    const novoTokenAtualizacao = jwt.sign(
      { usuarioId: dados.usuarioId, email: dados.email },
      SEGREDO_REFRESH,
      { expiresIn: '7d' }
    );
    res.json({ tokenAcesso: novoTokenAcesso, tokenAtualizacao: novoTokenAtualizacao });
  } catch (erro) {
    res.status(401).json({ erro: 'Token de atualização inválido ou expirado' });
  }
});

// =========================
// Rotas protegidas (usuário e todos)
// =========================

// Retorna dados do usuário autenticado
servidor.get('/perfil', checarToken, async (req, res) => {
  try {
    const usuario = await Usuario.findById(req.usuario.usuarioId).select('-senha');
    if (!usuario) {
      return res.status(404).json({ erro: 'Usuário não encontrado' });
    }
    res.json(usuario);
  } catch (erro) {
    res.status(500).json({ erro: 'Erro ao buscar usuário' });
  }
});

// Cria uma nova tarefa (todo)
servidor.post('/tarefas', checarToken, async (req, res) => {
  const { descricao, concluida } = req.body;
  if (!descricao) {
    return res.status(400).json({ erro: 'O campo descricao é obrigatório' });
  }
  try {
    const tarefa = new Tarefa({
      descricao,
      concluida: concluida || false,
      dono: req.usuario.usuarioId
    });
    await tarefa.save();
    res.status(201).json(tarefa);
  } catch (erro) {
    res.status(500).json({ erro: 'Erro ao criar tarefa' });
  }
});

// Lista todas as tarefas do usuário autenticado
servidor.get('/tarefas', checarToken, async (req, res) => {
  try {
    const tarefas = await Tarefa.find({ dono: req.usuario.usuarioId });
    res.json(tarefas);
  } catch (erro) {
    res.status(500).json({ erro: 'Erro ao buscar tarefas' });
  }
});

// Busca uma tarefa específica do usuário
servidor.get('/tarefas/:id', checarToken, async (req, res) => {
  try {
    const tarefa = await Tarefa.findOne({ _id: req.params.id, dono: req.usuario.usuarioId });
    if (!tarefa) {
      return res.status(404).json({ erro: 'Tarefa não encontrada' });
    }
    res.json(tarefa);
  } catch (erro) {
    res.status(500).json({ erro: 'Erro ao buscar tarefa' });
  }
});

// Atualiza uma tarefa do usuário
servidor.put('/tarefas/:id', checarToken, async (req, res) => {
  const { descricao, concluida } = req.body;
  try {
    const tarefa = await Tarefa.findOneAndUpdate(
      { _id: req.params.id, dono: req.usuario.usuarioId },
      { descricao, concluida },
      { new: true, runValidators: true }
    );
    if (!tarefa) {
      return res.status(404).json({ erro: 'Tarefa não encontrada' });
    }
    res.json(tarefa);
  } catch (erro) {
    res.status(500).json({ erro: 'Erro ao atualizar tarefa' });
  }
});

// Remove uma tarefa do usuário
servidor.delete('/tarefas/:id', checarToken, async (req, res) => {
  try {
    const tarefa = await Tarefa.findOneAndDelete({ _id: req.params.id, dono: req.usuario.usuarioId });
    if (!tarefa) {
      return res.status(404).json({ erro: 'Tarefa não encontrada' });
    }
    res.json({ mensagem: 'Tarefa removida com sucesso' });
  } catch (erro) {
    res.status(500).json({ erro: 'Erro ao remover tarefa' });
  }
});

// =========================
// Inicialização do servidor
// =========================
servidor.listen(3000, () => {
  console.log('Servidor disponível em http://localhost:3000');
});