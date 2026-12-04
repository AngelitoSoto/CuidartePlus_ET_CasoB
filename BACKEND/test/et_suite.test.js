const request = require("supertest");

const API_URL = "http://localhost:4445";

describe("Examen Transversal Caso B - Suite Automatizada Cuidarte+", () => {
  let adminToken = "";
  let medicoToken = "";
  let pacienteToken = "";

  // CP-01: Autenticación y emisión de JWT
  test("CP-01 [Funcional]: Login válido retorna token JWT para admin, médico y paciente", async () => {
    const resAdmin = await request(API_URL)
      .post("/autenticacion/login")
      .send({ nombre_usuario: "admin", password: "admin" });
    expect(resAdmin.status).toBe(200);
    expect(resAdmin.body.token).toBeDefined();
    adminToken = resAdmin.body.token;

    const resMed = await request(API_URL)
      .post("/autenticacion/login")
      .send({ nombre_usuario: "medico", password: "medico" });
    expect(resMed.status).toBe(200);
    medicoToken = resMed.body.token;

    const resPat = await request(API_URL)
      .post("/autenticacion/login")
      .send({ nombre_usuario: "paciente", password: "paciente" });
    expect(resPat.status).toBe(200);
    pacienteToken = resPat.body.token;
  });

  // CP-02: Control de Acceso Basado en Roles (RBAC - OWASP A01)
  test("CP-02 [Seguridad RBAC]: Usuario sin token recibe 401 y paciente no puede ver auditoría (403)", async () => {
    const sinToken = await request(API_URL).get("/auditoria");
    expect(sinToken.status).toBe(401);

    const pacienteEnAudit = await request(API_URL)
      .get("/auditoria")
      .set("Authorization", `Bearer ${pacienteToken}`);
    expect(pacienteEnAudit.status).toBe(403);

    const adminEnAudit = await request(API_URL)
      .get("/auditoria")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(adminEnAudit.status).toBe(200);
  });

  // CP-03: Validación de RUT Chileno (Módulo 11)
  test("CP-03 [Funcional]: Rechaza creación de paciente con RUT inválido (400)", async () => {
    const res = await request(API_URL)
      .post("/pacientes")
      .set("Authorization", `Bearer ${medicoToken}`)
      .send({
        rut: "11111111-9",
        primer_nombre: "Prueba",
        apellido_paterno: "Invalida",
        fecha_nacimiento: "1990-01-01"
      });
    expect(res.status).toBe(400);
  });

  // CP-04: Rendimiento base (NFR-PERF)
  test("CP-04 [No Funcional]: Tiempo de respuesta de /tipo-examen es menor a 300ms", async () => {
    const inicio = Date.now();
    const res = await request(API_URL)
      .get("/tipo-examen")
      .set("Authorization", `Bearer ${medicoToken}`);
    const duracion = Date.now() - inicio;

    expect(res.status).toBe(200);
    expect(duracion).toBeLessThan(300);
  });

  // CP-05: Verificación de mitigación OWASP A05 (Helmet activo y CORS restrictivo)
  test("CP-05 [Seguridad OWASP A05 - Mitigado]: Bloquea CORS no autorizado y protege cabeceras con Helmet", async () => {
    const resBloqueado = await request(API_URL)
      .get("/")
      .set("Origin", "http://sitio-externo-no-autorizado.com");

    expect(resBloqueado.status).toBe(500);
    expect(resBloqueado.headers["access-control-allow-origin"]).toBeUndefined();
    expect(resBloqueado.headers["x-powered-by"]).toBeUndefined();
    expect(resBloqueado.headers["x-content-type-options"]).toBe("nosniff");
  });

  // CP-06: Verificación de mitigación OWASP A07 (Rate Limiting en Login)
  test("CP-06 [Seguridad OWASP A07 - Mitigado]: Bloquea intentos de fuerza bruta en Login con HTTP 429", async () => {
    let codigoFinal = 0;
    for (let i = 0; i < 7; i++) {
      const res = await request(API_URL)
        .post("/autenticacion/login")
        .send({ nombre_usuario: "admin", password: "clave_incorrecta" });
      codigoFinal = res.status;
    }
    expect(codigoFinal).toBe(429);
  });
});