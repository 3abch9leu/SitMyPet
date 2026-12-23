package tn.esprit.sitmypet.announcement;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.time.LocalDate;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/** Faux animal-service : 1 est au propriétaire 7, 2 au propriétaire 8, 3 n'existe pas, 4 tombe en panne. */
@SpringBootTest(properties = {"eureka.client.enabled=false", "spring.cloud.config.enabled=false"})
@AutoConfigureMockMvc
@ActiveProfiles("h2")
class AnnouncementControllerTest {
    static final LocalDate START = LocalDate.now().plusDays(10);
    static final HttpServer ANIMALS = start();

    @Autowired
    MockMvc mvc;
    @Autowired
    AnnouncementRepository announcements;

    static HttpServer start() {
        try {
            var server = HttpServer.create(new InetSocketAddress("localhost", 0), 0);
            server.createContext("/api/animals/", call -> {
                String id = call.getRequestURI().getPath().replaceAll(".*/", "");
                byte[] body = "{\"id\":%s,\"ownerId\":%s,\"nom\":\"Rex\",\"espece\":\"chien\"}".formatted(id, id.equals("1") ? 7 : 8).getBytes();
                call.getResponseHeaders().set("Content-Type", "application/json");
                call.sendResponseHeaders(id.equals("3") ? 404 : id.equals("4") ? 500 : 200, body.length);
                call.getResponseBody().write(body);
                call.close();
            });
            // Faux OpenStreetMap : « Tunis » et « Ariana » sont connues, le reste ne l'est pas.
            server.createContext("/search", call -> {
                String q = call.getRequestURI().getQuery();
                String type = q.contains("Gouvernorat") ? "state" : "suburb";
                byte[] body = (q.contains("Tunis") || q.contains("Ariana") || q.contains("Gouvernorat")
                        ? "[{\"lat\":\"36.8065\",\"lon\":\"10.1815\",\"addresstype\":\"" + type + "\"}]" : "[]").getBytes();
                call.getResponseHeaders().set("Content-Type", "application/json");
                call.sendResponseHeaders(q.contains("Panne") ? 500 : 200, body.length);
                call.getResponseBody().write(body);
                call.close();
            });
            server.start();
            return server;
        } catch (IOException e) {
            throw new java.io.UncheckedIOException(e);
        }
    }

    @DynamicPropertySource
    static void address(DynamicPropertyRegistry registry) {
        registry.add("spring.cloud.discovery.client.simple.instances.animal-service[0].uri",
                () -> "http://localhost:" + ANIMALS.getAddress().getPort());
        registry.add("geocoding.url", () -> "http://localhost:" + ANIMALS.getAddress().getPort() + "/search");
    }

    @AfterAll
    static void stop() {
        ANIMALS.stop(0);
    }

    @BeforeEach
    void vide() {
        announcements.deleteAll();
    }

    private static String json(int animal, LocalDate from, LocalDate to, int min, int max) {
        return """
                {"animalId":%d,"typeGarde":"CHEZ_PROPRIETAIRE","adresse":"Tunis","dateDebut":"%s","dateFin":"%s",
                 "remunerationMin":%d,"remunerationMax":%d,"horaires":[{"heureDebut":"08:00"},{"heureDebut":"18:00","heureFin":"18:30"}]}"""
                .formatted(animal, from, to, min, max);
    }

    private static final String VALID = json(1, START, START.plusDays(3), 30, 45);

    private ResultActions send(long id, String role, MockHttpServletRequestBuilder request, String json) throws Exception {
        return mvc.perform(request.header("X-User-Id", id).header("X-User-Role", role)
                .contentType(MediaType.APPLICATION_JSON).content(json));
    }

    private String publish() throws Exception {
        send(7, "OWNER", post("/api/announcements"), VALID).andExpect(status().isCreated());
        return "/api/announcements/" + announcements.findAll().get(0).id;
    }

    @Test
    void publieModifiePuisAnnule() throws Exception {
        String url = publish();
        mvc.perform(get("/api/announcements")).andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].prix").value(45)).andExpect(jsonPath("$[0].statut").value("OUVERTE"))
                .andExpect(jsonPath("$[0].dateDebut").value(START.toString()))
                .andExpect(jsonPath("$[0].horaires[1].heureFin").value("18:30:00"));
        // Le même animal n'est pas revérifié : modifier marche même si animal-service est arrêté.
        send(7, "OWNER", put(url), VALID.replace("Tunis", "Ariana")).andExpect(jsonPath("$.adresse").value("Ariana"));

        send(7, "OWNER", delete(url), "").andExpect(status().isNoContent());
        mvc.perform(get("/api/announcements")).andExpect(jsonPath("$", hasSize(0)));
        send(7, "OWNER", get("/api/announcements/manage"), "").andExpect(jsonPath("$[0].statut").value("ANNULEE"));
        send(7, "OWNER", put(url), VALID).andExpect(status().isConflict());
        send(7, "OWNER", put(url + "/filled"), "").andExpect(status().isConflict());
    }

    @Test
    void uneAnnoncePourvueDisparaitDeLaListePublique() throws Exception {
        String url = publish();
        send(8, "OWNER", put(url + "/filled"), "").andExpect(status().isForbidden());
        send(7, "OWNER", put(url + "/filled"), "").andExpect(status().isNoContent());
        mvc.perform(get(url)).andExpect(jsonPath("$.statut").value("POURVUE"));
        mvc.perform(get("/api/announcements")).andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void verifieLAnimalAvantDePublier() throws Exception {
        int[][] cases = {{2, 403}, {3, 400}, {4, 503}};
        for (int[] c : cases) {
            send(7, "OWNER", post("/api/announcements"), VALID.replace("\"animalId\":1", "\"animalId\":" + c[0]))
                    .andExpect(status().is(c[1]));
        }
        send(7, "SITTER", post("/api/announcements"), VALID).andExpect(status().isForbidden());
        assertThat(announcements.count()).isZero();
    }

    @Test
    void refuseDatesEtPrixIncoherents() throws Exception {
        String[] invalid = {json(1, START, START.minusDays(1), 30, 45), json(1, LocalDate.now().minusDays(2), START, 30, 45),
                json(1, START, START, 50, 45), json(1, START, START, -1, 45), VALID.replace("Tunis", "")};
        for (String json : invalid) {
            send(7, "OWNER", post("/api/announcements"), json).andExpect(status().isBadRequest());
        }
    }

    @Test
    void chercheTrieEtDecoupeEnPages() throws Exception {
        publish();
        send(7, "OWNER", post("/api/announcements"), json(1, START.plusDays(20), START.plusDays(22), 10, 20)
                .replace("Tunis", "Sousse")).andExpect(status().isCreated()).andExpect(jsonPath("$.latitude").isEmpty());
        mvc.perform(get("/api/announcements?espece=chien")).andExpect(jsonPath("$", hasSize(2)));
        mvc.perform(get("/api/announcements?espece=chat")).andExpect(jsonPath("$", hasSize(0)));
        mvc.perform(get("/api/announcements").param("ville", "%")).andExpect(jsonPath("$", hasSize(0)));
        mvc.perform(get("/api/announcements?ville=sous")).andExpect(jsonPath("$[0].adresse").value("Sousse"));
        mvc.perform(get("/api/announcements?prixMax=30")).andExpect(jsonPath("$", hasSize(1)));
        mvc.perform(get("/api/announcements").param("du", START.plusDays(1).toString())).andExpect(jsonPath("$", hasSize(1)));
        mvc.perform(get("/api/announcements").param("au", START.plusDays(3).toString())).andExpect(jsonPath("$", hasSize(1)));
        mvc.perform(get("/api/announcements?tri=prix&taille=1")).andExpect(header().string("X-Total-Count", "2"))
                .andExpect(jsonPath("$", hasSize(1))).andExpect(jsonPath("$[0].prix").value(20));
        mvc.perform(get("/api/announcements?tri=prix_desc&taille=1&page=1")).andExpect(jsonPath("$[0].prix").value(20));
        mvc.perform(get("/api/announcements?tri=nimporte")).andExpect(status().isBadRequest());
    }

    @Test
    void laCarteEstUnPlusJamaisUnBlocage() throws Exception {
        send(7, "OWNER", post("/api/announcements"), VALID).andExpect(jsonPath("$.latitude").value(36.81))
                .andExpect(jsonPath("$.longitude").value(10.18));
        send(7, "OWNER", post("/api/announcements"), VALID.replace("Tunis", "Panne"))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.latitude").isEmpty());
        send(7, "OWNER", post("/api/announcements"), VALID.replace("Tunis", "Gouvernorat"))
                .andExpect(jsonPath("$.latitude").isEmpty());
    }

    @Test
    void seulLeProprietaireOuUnAdminModifie() throws Exception {
        String url = publish();
        send(8, "OWNER", put(url), VALID).andExpect(status().isForbidden());
        send(8, "OWNER", delete(url), "").andExpect(status().isForbidden());
        send(8, "OWNER", get("/api/announcements/manage"), "").andExpect(jsonPath("$", hasSize(0)));
        send(1, "ADMIN", put(url), VALID).andExpect(status().isOk());
        send(1, "ADMIN", get("/api/announcements/manage"), "").andExpect(jsonPath("$", hasSize(1)));
    }
}
