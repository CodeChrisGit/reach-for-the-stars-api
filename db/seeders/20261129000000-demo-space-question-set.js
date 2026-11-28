'use strict';

const QUESTIONS = [
  ['Which planet is known as the Red Planet?', ['Venus', 'Mars', 'Jupiter', 'Mercury'], 1],
  ['What is the largest planet in our solar system?', ['Saturn', 'Earth', 'Jupiter', 'Neptune'], 2],
  ['Which galaxy contains our solar system?', ['Andromeda', 'Milky Way', 'Sombrero', 'Whirlpool'], 1],
  ['What is the name of Earth\'s natural satellite?', ['The Moon', 'Titan', 'Europa', 'Phobos'], 0],
  ['Which star is closest to Earth?', ['Sirius', 'Polaris', 'Proxima Centauri', 'The Sun'], 3],
];

module.exports = {
  async up(queryInterface) {
    const db = queryInterface.sequelize;

    await queryInterface.bulkDelete('question_sets', { title: 'Space & Astronomy' }, {});

    const [[host]] = await db.query(
      "SELECT user_id AS id FROM users WHERE school_id = '2099-0001'",
    );

    await queryInterface.bulkInsert('question_sets', [{
      host_id: host.id,
      title: 'Space & Astronomy',
      description: 'Explore planets, stars, and galaxies',
      subject: 'Science',
      grade_level: 'Middle School',
    }]);

    const [[questionSet]] = await db.query(
      "SELECT id FROM question_sets WHERE title = 'Space & Astronomy'",
    );

    await queryInterface.bulkInsert(
      'questions',
      QUESTIONS.map(([text], index) => ({
        question_set_id: questionSet.id,
        position: index + 1,
        text,
        type: 'multiple_choice',
        time_limit_sec: 20,
      })),
    );

    const [questions] = await db.query(
      `SELECT id FROM questions WHERE question_set_id = ${questionSet.id} ORDER BY position`,
    );

    const choices = [];
    questions.forEach((question, questionIndex) => {
      QUESTIONS[questionIndex][1].forEach((text, choiceIndex) => {
        choices.push({
          question_id: question.id,
          choice_index: choiceIndex,
          text,
          is_correct: choiceIndex === QUESTIONS[questionIndex][2],
        });
      });
    });

    await queryInterface.bulkInsert('choices', choices);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete(
      'question_sets',
      { title: 'Space & Astronomy' },
      {},
    );
  },
};
