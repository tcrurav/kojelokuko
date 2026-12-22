const rows = [
  [
    "Un programa guarda cuántos alumnos hay en clase. ¿Qué nombre ayuda más a entender ese dato?",
    "numeroDeAlumnos",
    "dato1",
    "LEFT",
    "Un nombre descriptivo permite saber qué guarda el dato sin tener que buscarlo en otras partes del programa.",
  ],
  [
    "Una aplicación debe calcular la media de dos notas: 6 y 8. ¿Qué pasos son correctos?",
    "Sumar las notas y dividir entre 3",
    "Sumar las notas y dividir entre 2",
    "RIGHT",
    "La media se obtiene sumando las notas y dividiendo por la cantidad de notas. Aquí hay dos: la media es 7.",
  ],
  [
    "Un programa muestra «Aprobado» si la nota es 5 o más. ¿Qué debe mostrar con un 5 exacto?",
    "Aprobado",
    "Suspenso",
    "LEFT",
    "La regla incluye el 5. Probar justo ese valor ayuda a detectar errores en el límite entre aprobado y suspenso.",
  ],
  [
    "Hay que mostrar los nombres de 30 alumnos. ¿Qué solución se adapta mejor si mañana son 31?",
    "Escribir una instrucción distinta para cada alumno",
    "Repetir la misma instrucción para cada nombre de la lista",
    "RIGHT",
    "Una repetición recorre los nombres que haya en la lista. No hace falta añadir una instrucción cada vez que llega un alumno.",
  ],
  [
    "Un formulario pide una edad en años y alguien escribe «hola». ¿Qué debería hacer la aplicación?",
    "Guardar una edad de 0 sin avisar",
    "Pedir un número e indicar qué campo hay que corregir",
    "RIGHT",
    "El texto no es una edad válida. Explicar el problema permite corregirlo sin guardar un dato inventado.",
  ],
  [
    "Quieres comprobar un programa que suma dos números. ¿Qué prueba aporta información sobre si suma bien?",
    "Introducir 2 y 3 y comprobar que devuelve 5",
    "Comprobar que aparece el botón «Sumar»",
    "LEFT",
    "Comparar el resultado con una suma conocida comprueba el cálculo. Ver el botón solo comprueba que está en pantalla.",
  ],
  [
    "Un programa da un resultado inesperado. ¿Qué conviene hacer antes de cambiarlo?",
    "Repetir los pasos y anotar los datos que producen el fallo",
    "Cambiar varias instrucciones y ver si mejora",
    "LEFT",
    "Conocer los pasos y los datos permite repetir el fallo y comprobar después si el cambio lo corrige.",
  ],
  [
    "Dos alumnos tienen el mismo nombre. ¿Cómo puede distinguirlos una aplicación de notas?",
    "Guardando solo el nombre de cada uno",
    "Asignando a cada alumno un identificador diferente",
    "RIGHT",
    "Un identificador único distingue a las personas aunque compartan nombre. Así sus notas no se mezclan.",
  ],
  [
    "Una lista contiene Ana, Luis y Ana. ¿Cuántos nombres distintos hay?",
    "Dos",
    "Tres",
    "LEFT",
    "Hay tres entradas, pero solo dos nombres diferentes: Ana y Luis. Contar entradas y contar valores distintos son tareas diferentes.",
  ],
  [
    "Una aplicación ordena como números las puntuaciones 2, 10 y 3 de menor a mayor. ¿Qué resultado esperas?",
    "10, 2, 3",
    "2, 3, 10",
    "RIGHT",
    "Al ordenar números se compara su valor: 2 es menor que 3 y ambos son menores que 10.",
  ],
  [
    "Un contador empieza en 0. Cada pulsación suma 1. Tras tres pulsaciones, ¿cuánto vale?",
    "2",
    "3",
    "RIGHT",
    "El contador pasa de 0 a 1, después a 2 y finalmente a 3. El valor se actualiza en cada pulsación.",
  ],
  [
    "Una aplicación permite entrar si tienes invitación Y has confirmado asistencia. Solo tienes invitación. ¿Puedes entrar?",
    "No, falta confirmar la asistencia",
    "Sí, basta con tener invitación",
    "LEFT",
    "Cuando la regla exige una condición Y otra, deben cumplirse las dos a la vez.",
  ],
  [
    "Una actividad permite participar con un libro O una revista; cualquiera sirve. Llevas solo una revista. ¿Cumples la regla?",
    "Sí, basta con una de las dos cosas",
    "No, hay que llevar ambas",
    "LEFT",
    "En esta regla basta con cumplir una de las alternativas. No se exige llevar las dos cosas.",
  ],
  [
    "Has corregido el cálculo de notas de una aplicación. ¿Qué conviene hacer antes de usarla con toda la clase?",
    "Dar por hecho que ya funciona porque el cambio es pequeño",
    "Probar varias notas con resultados esperados conocidos",
    "RIGHT",
    "Incluso un cambio pequeño puede introducir un error. Probar casos conocidos ayuda a comprobar la corrección.",
  ],
  [
    "Una aplicación no consigue guardar una tarea. ¿Qué mensaje ayuda más a quien la usa?",
    "No se pudo guardar la tarea. Vuelve a intentarlo",
    "Tarea guardada",
    "LEFT",
    "El mensaje debe reflejar lo ocurrido y orientar el siguiente paso. Confirmar un guardado que falló puede hacer que se pierda trabajo.",
  ],
  [
    "El mismo cálculo de nota final se usa en tres pantallas. La regla es idéntica. ¿Qué facilita cambiarla después?",
    "Copiar el cálculo por separado en cada pantalla",
    "Guardar el cálculo en una función y usarla en las tres",
    "RIGHT",
    "Una función agrupa instrucciones que pueden reutilizarse. Al compartir el cálculo, la regla se cambia en un único lugar.",
  ],
  [
    "Vas a modificar un programa que funciona. ¿Para qué sirve guardar antes una versión en el historial del proyecto?",
    "Para garantizar que el nuevo código no tendrá errores",
    "Para poder consultar o recuperar la versión anterior",
    "RIGHT",
    "El historial conserva versiones y permite comparar cambios o recuperar trabajo. No impide cometer errores en los cambios nuevos.",
  ],
  [
    "Una aplicación busca alumnos con nota mayor que 7. ¿Debe incluir a quien tiene exactamente un 7?",
    "No, 7 no es mayor que 7",
    "Sí, 7 también cumple la condición",
    "LEFT",
    "Mayor que excluye el valor del límite. Para incluir el 7 habría que pedir una nota mayor o igual que 7.",
  ],
  [
    "Una lista de tareas está vacía. El programa cuenta sus elementos. ¿Qué resultado es correcto?",
    "0",
    "1",
    "LEFT",
    "Una lista vacía contiene cero elementos. Conviene comprobar este caso además de probar listas con datos.",
  ],
  [
    "Una instrucción aplica una norma especial del centro. ¿Qué comentario ayuda a entenderla meses después?",
    "Aquí se hace un cálculo",
    "Se redondea al entero superior porque lo exige la norma del centro",
    "RIGHT",
    "Un comentario útil explica el motivo de una decisión. Decir solo que se calcula algo no aclara por qué se hace de esa manera.",
  ],
];

module.exports = {
  async up(q) {
    await q.bulkInsert(
      "Question",
      rows.map((r) => ({
        statement: r[0],
        leftOption: r[1],
        rightOption: r[2],
        correctOption: r[3],
        explanation: r[4],
        categoryId: 1,
      })),
    );
  },
  async down(q) {
    await q.bulkDelete("Question", {
      statement: rows.map((r) => r[0]),
      categoryId: 1,
    });
  },
};
