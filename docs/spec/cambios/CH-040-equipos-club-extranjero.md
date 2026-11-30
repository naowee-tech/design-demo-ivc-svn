# CH-040 · Equipos con club extranjero en competición «Otro»

| | |
|---|---|
| **Versión** | v0.5.0 · 2026-11-30 |
| **Ámbito** | Demo · Registro de infractores, bloque B «Hechos y conducta» |
| **Campos** | 34 Competición · 35 Equipo local · 36 Equipo visitante (diccionario del IVC, HU-26.3) |
| **Dónde verlo** | `suid/app.html#/control-acceso/infractores/nuevo?paso=hec` → Competición «Otro» → «Otro» |
| **Tipo** | Ajuste. Se aparta de la especificación en un punto (ver «Qué cambia respecto a la especificación») |

## 1. Qué pasaba

Con la competición en «Otro» y la opción «Otro» de la competición (por ejemplo, «Copa alemana»), el
formulario seguía ofreciendo en los dos equipos la lista de clubes colombianos. «Otro» era solo la
última opción de esa lista, bajo unos 36 clubes.

## 2. Por qué afectaba el flujo

- **El caso real no tenía camino visible.** Quien registra un hecho de un torneo extranjero tenía que
  recorrer una lista de clubes que no aplican hasta encontrar «Otro» al final.
- **La lista decía una cosa y la competición otra.** El contexto ya es «competición no colombiana» y la
  pantalla seguía mostrando solo equipos colombianos.
- **«Otro» se mezclaba con los clubes.** Elegirlo abría el campo manual, pero seguía siendo un valor
  más de la lista y no una decisión aparte.
- **La regla «local distinto de visitante» no cubría los textos.** Dos veces «Otro» pasaban sin
  comparar lo escrito, así que «Bayern» contra «Bayern» se guardaba.

## 3. Cómo entra ahora

1. El usuario elige la competición **«Otro»**; después elige **Copa Libertadores**, **Copa
   Suramericana** u **Otro** (con nombre de la competición a mano).
2. Encima de cada equipo (local y visitante) aparece un selector de **Club colombiano / Club
   extranjero**. Arranca en «colombiano».
3. **Club colombiano:** el selector de siempre, con los clubes DIMAYOR.
4. **Club extranjero:** la lista se esconde y se muestra el campo **«Equipo … (manual)»**, obligatorio.
5. Cada equipo se decide por separado: un partido de club colombiano contra uno extranjero es válido.
6. Si cambia la competición, los dos selectores vuelven a «colombiano» y los equipos se vacían.
7. Al guardar, se rechaza el registro si local y visitante son el mismo club, sin importar mayúsculas,
   espacios ni si uno vino de la lista y el otro se escribió.
8. Al **editar** un registro guardado con competición «Otro», el equipo que no esté en la lista DIMAYOR
   se abre como «Club extranjero» con su nombre en el campo manual.

Con cualquier otra competición (Liga, Copa, Torneo, Liga Femenina) nada cambia: no aparece el
selector y la lista ya no trae «Otro».

## 4. Qué cambia respecto a la especificación

Los campos 35 y 36 piden permitir «cualquiera de los 36 equipos afiliados a DIMAYOR independiente de
la competencia» y, con competición «Otro», una opción «Otro» con registro manual. La demo hace lo
segundo con una decisión previa («colombiano o extranjero») en lugar de una opción al final de la
lista. **Hay que confirmarlo con el IVC** antes de llevarlo a producción.

## 5. Qué se necesita en el front

Referencia: `suid/gi-form.js` (demo en HTML plano). En `suite-web-ivc` se rehace con el SDK.

- **Estado del formulario:** un indicador por equipo (colombiano o extranjero) que no se guarda como
  dato; solo decide qué control se muestra.
- **Controles:** una selección única de dos opciones sobre cada equipo, el selector de clubes y un
  campo de texto. Falta confirmar con el SDK cuál es el componente de selección de dos opciones;
  `NwtSelect` y `NwtTextField` llevan `nwtSize` explícito.
- **Visibilidad:** el selector de origen solo se muestra con competición «Otro»; el campo manual,
  solo con «extranjero».
- **Validación:** el campo manual es obligatorio con «extranjero» (hasta 80 caracteres); local ≠
  visitante comparando texto normalizado (recortado y sin distinguir mayúsculas).
- **Reinicio:** cambiar la competición limpia equipos y vuelve los dos indicadores a «colombiano».
- **Edición:** al abrir un registro, un equipo con texto y sin código se muestra como «extranjero».
- **Contador de campos:** el campo manual cuenta como obligatorio mientras esté visible.

## 6. Qué se necesita en el back

El modelo de `docs/spec/arquitectura.md` ya trae las columnas; lo que falta son las reglas.

| Dato | Regla propuesta |
|---|---|
| `competition_code` | Catálogo de competiciones; «Otro» habilita `competition_other_code` o `competition_other_text` |
| `home_team_code` / `away_team_code` | Código del catálogo de equipos DIMAYOR; nulo si el club es extranjero |
| `home_team_other_text` / `away_team_other_text` | Texto del club extranjero (hasta 80); obligatorio si no hay código; nulo si hay código |

- **Exclusión:** por equipo, o hay código o hay texto, nunca los dos ni ninguno. Respuesta 422 con el
  campo y la causa.
- **Cuándo se acepta texto:** solo con `competition_code = OTHER`. Con otras competiciones se rechaza
  `*_team_other_text`.
- **Local ≠ visitante:** comparar por código cuando ambos lo tienen, y por texto normalizado (recortado,
  minúsculas, sin acentos) cuando alguno es texto. Un código y un texto no se igualan.
- **Sin campo de origen:** «colombiano o extranjero» se deduce de `*_team_code` nulo o no, así que no
  hace falta columna nueva. La ficha y la edición usan esa misma regla.
- **Catálogo:** la hoja «Catálogos» del IVC trae 4 equipos; `GET /sanction-catalogs` debe devolver los 36
  de DIMAYOR (ver «Equipos» en las preguntas abiertas de la base técnica).
- **Carga masiva:** una fila con equipo extranjero trae el texto y deja el código vacío; la
  validación por fila aplica las mismas reglas.
- **Búsqueda:** el texto libre no normaliza el nombre del club («Bayern» y «Bayern Múnich» son
  distintos); si se quiere buscar por club extranjero, hace falta un catálogo o una normalización.

## 7. Preguntas abiertas

1. ¿El IVC acepta el selector «colombiano o extranjero» o exige la opción «Otro» al final de la lista?
2. ¿Copa Libertadores y Copa Suramericana también admiten clubes extranjeros? Hoy solo «Otro» lo hace.
3. ¿Se necesita el país del club extranjero? La especificación no lo pide.
4. ¿El diccionario pide los 36 clubes en todas las competiciones? La demo todavía filtra por competición.
5. ¿Se mantiene el texto libre o se arma un catálogo de clubes extranjeros frecuentes?

## 8. Cómo se probó

Se recorrió en el navegador: abrir el formulario en el bloque B, elegir competición «Otro» y luego
«Otro», elegir «Club extranjero» en el local, y comprobar que el selector de clubes se esconde y el
campo manual aparece. Sin errores de consola. No se recorrieron la validación al guardar ni la
edición de un registro guardado.
