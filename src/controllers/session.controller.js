const { matchedData } = require('express-validator');
const sessionService = require('../services/session.service');

function sessionToJson(session) {
  return {
    code: session.join_code,
    status: sessionService.toApiStatus(session.status),
    question_set_id: session.question_set_id,
    host_id: session.host_id,
    current_position: session.current_position,
    duration_sec: session.duration_sec,
    started_at: session.started_at,
    ends_at: session.ends_at,
    created_at: session.created_at,
  };
}

async function create(req, res) {
  const { question_set_id } = matchedData(req, { locations: ['body'] });
  const session = await sessionService.create(question_set_id, req.user);
  res.status(201).json(sessionToJson(session));
}

async function get(req, res) {
  const { code } = matchedData(req);
  const session = await sessionService.findOrFail(code);
  res.status(200).json(sessionToJson(session));
}

async function changeStatus(req, res) {
  const { code, ...changes } = matchedData(req, { locations: ['params', 'body'] });
  const session = await sessionService.changeStatus(code, changes, req.user);
  res.status(200).json(sessionToJson(session));
}

module.exports = { create, get, changeStatus };