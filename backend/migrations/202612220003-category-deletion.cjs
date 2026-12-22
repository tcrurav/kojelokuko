module.exports = {
  async up(q, S) {
    // Existing games retain their snapshots when the source questions are removed.
    await q.changeColumn("GameQuestion", "questionId", {
      type: S.INTEGER.UNSIGNED,
      allowNull: true,
    });
  },
  async down(q, S) {
    const [rows] = await q.sequelize.query(
      "SELECT id FROM GameQuestion WHERE questionId IS NULL LIMIT 1",
    );
    if (rows.length)
      throw new Error(
        "Cannot restore required question references after source questions have been deleted",
      );
    await q.changeColumn("GameQuestion", "questionId", {
      type: S.INTEGER.UNSIGNED,
      allowNull: false,
    });
  },
};
