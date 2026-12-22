module.exports = {
  async up(q, S) {
    const reference = (model, allowNull) => ({
      type: S.INTEGER.UNSIGNED,
      allowNull,
      references: { model, key: "id" },
      onDelete: "RESTRICT",
      onUpdate: "CASCADE",
    });
    await q.createTable("Category", {
      id: {
        type: S.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      teacherId: reference("Teacher", true),
      name: { type: S.STRING(120), allowNull: false },
      isPublic: { type: S.BOOLEAN, allowNull: false, defaultValue: false },
    });
    await q.addConstraint("Category", {
      fields: ["teacherId", "name"],
      type: "unique",
      name: "unique_teacher_category",
    });
    // Both existing installations and fresh seed runs need these stable IDs.
    await q.bulkInsert("Category", [
      { id: 1, name: "documentación-fáciles", isPublic: true },
      { id: 2, name: "documentación-difíciles", isPublic: true },
    ]);
    await q.addColumn("Question", "categoryId", {
      type: S.INTEGER.UNSIGNED,
      allowNull: true,
    });
    await q.sequelize.query(
      "UPDATE Question SET categoryId = CASE WHEN LOWER(TRIM(difficulty)) IN ('baja','bajo','fácil','facil','easy','low') THEN 1 ELSE 2 END",
    );
    await q.changeColumn("Question", "categoryId", {
      type: S.INTEGER.UNSIGNED,
      allowNull: false,
    });
    await q.addConstraint("Question", {
      fields: ["categoryId"],
      type: "foreign key",
      name: "question_category",
      references: { table: "Category", field: "id" },
      onDelete: "RESTRICT",
      onUpdate: "CASCADE",
    });
    await q.sequelize.query(
      "ALTER TABLE Question DROP COLUMN category, DROP COLUMN difficulty",
    );
  },
  async down(q, S) {
    // Rolling back a private bank into a globally shared one would expose its contents.
    const [owned] = await q.sequelize.query(
      "SELECT id FROM Category WHERE teacherId IS NOT NULL LIMIT 1",
    );
    if (owned.length)
      throw new Error(
        "Cannot roll back teacher-owned categories into a shared bank",
      );
    for (const field of ["category", "difficulty"])
      await q.addColumn("Question", field, {
        type: S.STRING(120),
        allowNull: false,
        defaultValue: "",
      });
    await q.sequelize.query(
      "UPDATE Question q JOIN Category c ON q.categoryId=c.id SET q.category=c.name, q.difficulty=IF(c.id=1,'Baja','Media')",
    );
    await q.removeConstraint("Question", "question_category");
    await q.removeColumn("Question", "categoryId");
    await q.dropTable("Category");
  },
};
