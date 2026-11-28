// ONE Sequelize instance (one connection pool) for the whole API.
// Every other file imports it from here - nobody opens a second one.
const { Sequelize, DataTypes } = require('sequelize');
const env = require('../config/env');
const dbConfig = require('../config/database')[env.nodeEnv];

const { use_env_variable: useEnvVariable, ...sequelizeOptions } = dbConfig;
const sequelize = useEnvVariable
  ? new Sequelize(process.env[useEnvVariable], sequelizeOptions)
  : new Sequelize(
    dbConfig.database,
    dbConfig.username,
    dbConfig.password,
    sequelizeOptions
  );

// 1. Load models
const User = require('./user')(sequelize, DataTypes);
const QuestionSet = require('./question-set')(sequelize, DataTypes);
const Question = require('./question')(sequelize, DataTypes);
const Choice = require('./choice')(sequelize, DataTypes);
const GameSession = require('./game-session')(sequelize, DataTypes);
const Player = require('./player')(sequelize, DataTypes);
const Answer = require('./answer')(sequelize, DataTypes);
const ChestOffer = require('./chest-offer')(sequelize, DataTypes);
const ChestSlot = require('./chest-slot')(sequelize, DataTypes);

// 2. Define Associations (ERD Relationships)
User.hasMany(QuestionSet, { foreignKey: 'host_id' });
QuestionSet.belongsTo(User, { foreignKey: 'host_id', as: 'host' });
QuestionSet.hasMany(Question, { foreignKey: 'question_set_id', as: 'questions' });
Question.belongsTo(QuestionSet, { foreignKey: 'question_set_id', as: 'questionSet' });
Question.hasMany(Choice, { foreignKey: 'question_id', as: 'choices' });
Choice.belongsTo(Question, { foreignKey: 'question_id', as: 'question' });

User.hasMany(GameSession, { foreignKey: 'host_id' });
GameSession.belongsTo(User, { foreignKey: 'host_id', as: 'host' });

QuestionSet.hasMany(GameSession, { foreignKey: 'question_set_id' });
GameSession.belongsTo(QuestionSet, { foreignKey: 'question_set_id', as: 'questionSet' });

GameSession.hasMany(Player, { foreignKey: 'session_id' });
Player.belongsTo(GameSession, { foreignKey: 'session_id', as: 'session' });
Player.hasMany(Answer, { foreignKey: 'player_id', as: 'answers' });
Answer.belongsTo(Player, { foreignKey: 'player_id', as: 'player' });
Question.hasMany(Answer, { foreignKey: 'question_id', as: 'answers' });
Answer.belongsTo(Question, { foreignKey: 'question_id', as: 'question' });
Answer.hasOne(ChestOffer, { foreignKey: 'answer_id', as: 'chestOffer' });
ChestOffer.belongsTo(Answer, { foreignKey: 'answer_id', as: 'answer' });
ChestOffer.hasMany(ChestSlot, { foreignKey: 'chest_offer_id', as: 'slots' });
ChestSlot.belongsTo(ChestOffer, { foreignKey: 'chest_offer_id', as: 'offer' });

// 3. Export everything
module.exports = {
  sequelize,
  Sequelize,
  DataTypes,
  User,
  QuestionSet,
  Question,
  Choice,
  GameSession,
  Player,
  Answer,
  ChestOffer,
  ChestSlot,
};