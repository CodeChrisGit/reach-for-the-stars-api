'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('game_sessions', 'current_position', {
      type: Sequelize.INTEGER,
      allowNull: false,
      defaultValue: 0,
    });
    await queryInterface.addColumn('game_sessions', 'question_started_at', {
      type: Sequelize.DATE,
      allowNull: true,
    });

    await queryInterface.addColumn('players', 'current_position', {
      type: Sequelize.INTEGER,
      allowNull: false,
      defaultValue: 0,
    });
    await queryInterface.addColumn('players', 'question_started_at', {
      type: Sequelize.DATE,
      allowNull: true,
    });
    await queryInterface.addColumn('players', 'pending_chest', {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    });
    await queryInterface.addColumn('players', 'finished_at', {
      type: Sequelize.DATE,
      allowNull: true,
    });

    await queryInterface.sequelize.query(`
      UPDATE game_sessions
         SET current_position = 1,
             question_started_at = COALESCE(started_at, NOW()),
             ends_at = COALESCE(
               ends_at,
               COALESCE(started_at, NOW()) + duration_sec * INTERVAL '1 second'
             )
       WHERE status = 'ACTIVE'
    `);
    await queryInterface.sequelize.query(`
      UPDATE players AS p
         SET current_position = 1,
             question_started_at = COALESCE(p.question_served_at, s.started_at, NOW()),
             question_served_at = COALESCE(p.question_served_at, s.started_at, NOW())
        FROM game_sessions AS s
       WHERE p.session_id = s.id
         AND s.status = 'ACTIVE'
    `);
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('players', 'finished_at');
    await queryInterface.removeColumn('players', 'pending_chest');
    await queryInterface.removeColumn('players', 'question_started_at');
    await queryInterface.removeColumn('players', 'current_position');
    await queryInterface.removeColumn('game_sessions', 'question_started_at');
    await queryInterface.removeColumn('game_sessions', 'current_position');
  },
};
