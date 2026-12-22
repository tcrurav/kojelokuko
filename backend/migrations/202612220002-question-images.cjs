module.exports = {
  async up(q, S) {
    await q.createTable("QuestionImage", {
      id: {
        type: S.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      content: { type: S.BLOB("medium"), allowNull: false },
    });
    for (const table of ["Question", "GameQuestion"]) {
      await q.addColumn(table, "imageId", {
        type: S.INTEGER.UNSIGNED,
        allowNull: true,
        references: { model: "QuestionImage", key: "id" },
        onDelete: "RESTRICT",
        onUpdate: "CASCADE",
      });
    }
    await q.addColumn("Question", "imageAlt", {
      type: S.STRING(240),
      allowNull: true,
    });
  },
  async down(q) {
    await q.removeColumn("Question", "imageAlt");
    for (const table of ["GameQuestion", "Question"])
      await q.removeColumn(table, "imageId");
    await q.dropTable("QuestionImage");
  },
};
