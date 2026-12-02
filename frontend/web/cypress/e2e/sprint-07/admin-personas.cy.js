import { login } from "../../support/sprint01";
import { read } from "../sprint-04/helpers";

// S07-TC-280 a 282 · Panel del administrador, Fase A4 (Personas), con la API real: Usuarios con chips por rol, búsqueda,
// detalle con pestañas y el teléfono solo con «Mostrar» (D-127); Verificación con contadores, vista previa segura del
// documento y «Observar» con nota de 10 a 500 caracteres que baja el contador de la pestaña y del menú; Desempeño de
// técnicos de 30 días (D-126) con su filtro y el acceso al perfil. Lección de DEF-91: los contadores y los datos que
// llegan después se leen con .should(), nunca con .then() sobre la pantalla recién pedida.
const nav = () => cy.get('nav[aria-label="Administración"]');
const NOTE = "Falta el certificado vigente (nota sintética E2E).";

describe("Panel del administrador: Personas (Fase A4)", () => {
  it("S07-TC-280 Usuarios filtra por rol con su contador, busca, abre el detalle con pestañas y muestra el teléfono solo con «Mostrar»", () => {
    cy.intercept("GET", "**/api/v1/admin/users?*").as("users");
    cy.intercept("POST", "**/api/v1/admin/users/*/phone-reveal").as("reveal");
    login("admin");
    nav().contains("button", "Usuarios").click();
    cy.wait("@users").then(({ response }) => {
      cy.contains("h2", `Usuarios · ${response.body.data.total}`).should("be.visible");
    });
    cy.get('[role="group"][aria-label="Filtrar por rol"]').contains("button", /^Técnicos \(\d+\)$/).click().should("have.attr", "aria-pressed", "true");
    cy.wait("@users").its("request.url").should("contain", "role=technician");
    cy.get('form[aria-label="Buscar usuarios"] input[type="search"]').type("e2e-technician-active@");
    cy.wait("@users").its("request.url").should("contain", "q=e2e-technician-active");
    cy.contains(".adm-users-table tbody tr", "e2e-technician-active@example.test").find("button.adm-row-open").click();
    cy.get('[role="tablist"][aria-label="Secciones del usuario"] [role="tab"]').should(($tabs) => {
      expect([...$tabs].map((tab) => tab.textContent)).to.deep.eq(["Datos", "Actividad", "Ofertas", "Auditoría"]);
    });
    cy.get(".adm-phone > span").first().invoke("text").should("match", /^••• ••• \d{3}$/);
    cy.get('button[aria-label="Mostrar el teléfono"]').click();
    cy.wait("@reveal").then(({ response }) => {
      expect(response.statusCode).to.eq(200);
      expect(response.headers["cache-control"]).to.contain("no-store");
    });
    cy.get(".adm-phone > span").first().invoke("text").should("match", /^9\d{8}$/);
    cy.get('button[aria-label="Mostrar el teléfono"]').should("not.exist");
    cy.contains('[role="tab"]', "Ofertas").click().should("have.attr", "aria-selected", "true");
    cy.get('[role="tabpanel"][aria-labelledby$="-tab-offers"]').should("not.contain", "Cargando");
  });

  it("S07-TC-281 Verificación cuenta por pestaña, muestra el documento en vista previa y «Observar» con nota baja el contador de la pestaña y del menú", () => {
    cy.intercept("GET", "**/api/v1/admin/technicians/*/documents/*/preview").as("preview");
    cy.intercept("POST", "**/api/v1/admin/technicians/*/reviews").as("review");
    login("admin");
    read("/admin/technicians?tab=pending").then(({ body }) => {
      const pending = body.data.tab_counts.pending;
      expect(pending, "técnicos por revisar de la siembra").to.be.at.least(2);
      nav().contains("button", "Verificación de técnicos").click();
      const tab = () => cy.get('[role="tablist"][aria-label="Bandeja de verificación"]').contains('[role="tab"]', "Por revisar");
      tab().find(".adm-tab-count").should("have.text", String(pending));
      cy.get('[aria-label="Revisar a Técnico E2E por rechazar"]').should("contain", "Esperando").click();
      cy.contains('button[aria-label^="Ver "]', "Ver").click();
      cy.wait("@preview").then(({ response }) => {
        expect(response.statusCode).to.eq(200);
        expect(response.headers["content-security-policy"]).to.contain("sandbox");
        expect(response.headers["cache-control"]).to.contain("no-store");
        expect(response.headers["x-content-type-options"]).to.eq("nosniff");
      });
      cy.get('.adm-preview :is(img, iframe)').should("have.attr", "src").and("match", /^blob:/);
      cy.get('.adm-documents a[href]').should("not.exist");
      cy.contains("header button", "Observar").click();
      cy.get("dialog").within(() => {
        cy.get("textarea").type("Muy corta");
        cy.contains("button", "Observar").click();
        cy.contains("Escribe la nota (al menos 10 caracteres).").should("be.visible");
        cy.get("textarea").clear().type(NOTE);
        cy.contains("button", "Observar").click();
      });
      cy.wait("@review").its("response.statusCode").should("eq", 201);
      cy.contains('[role="status"]', "Observamos a Técnico E2E por rechazar y le avisamos.").should("be.visible");
      tab().find(".adm-tab-count").should("have.text", String(pending - 1));
      nav().contains("button", "Verificación de técnicos").find(".panel-nav-badge").should("have.text", String(pending - 1));
    });
  });

  it("S07-TC-282 Desempeño muestra los técnicos de 30 días con la nota de las cancelaciones, filtra solo las alertas y abre el perfil", () => {
    cy.intercept("GET", "**/api/v1/admin/technicians/performance*").as("performance");
    login("admin");
    nav().contains("button", "Desempeño de técnicos").click();
    cy.wait("@performance").then(({ response }) => {
      const items = response.body.data.items;
      expect(items.length, "técnicos activos de la siembra").to.be.greaterThan(0);
      cy.get(".adm-performance-table caption").should("have.text", `Desempeño de técnicos (${items.length})`);
    });
    cy.get('[role="note"]').should("contain", "Las cancelaciones son solo informativas: no cuentan para la señal.");
    cy.get(".adm-performance-table thead").should("contain", "Solo informativa");
    cy.contains("button", "Solo con desempeño bajo").click().should("have.attr", "aria-pressed", "true");
    cy.wait("@performance").its("request.url").should("contain", "alert=1");
    cy.contains("button", "Solo con desempeño bajo").click().should("have.attr", "aria-pressed", "false");
    cy.wait("@performance").its("request.url").should("not.contain", "alert=1");
    cy.get('.adm-performance-table tbody button[aria-label^="Ver el perfil de "]').first().click();
    nav().contains("button", "Usuarios").should("have.attr", "aria-current", "page");
    cy.get('[role="tablist"][aria-label="Secciones del usuario"]').contains('[role="tab"]', "Ofertas").should("be.visible");
  });
});
