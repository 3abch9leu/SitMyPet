package tn.esprit.sitmypet.animal;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.AbstractMockHttpServletRequestBuilder;

@SpringBootTest(properties = {"eureka.client.enabled=false", "spring.cloud.config.enabled=false"})
@AutoConfigureMockMvc
@ActiveProfiles("h2")
class AnimalControllerTest {
    static final String REX = """
            {"nom":"Rex","espece":"chien","sexe":"MALE","poids":12.5,"sterilise":true,"vaccine":true,
             "maladieContagieuse":false,"dossierMedical":false,"etatCritique":false}""";

    @Autowired
    MockMvc mvc;
    @Autowired
    AnimalRepository animals;
    @Autowired
    AnimalPhotoRepository photos;

    @BeforeEach
    void vide() {
        photos.deleteAll();
        animals.deleteAll();
    }

    private ResultActions as(long id, String role, AbstractMockHttpServletRequestBuilder<?> request) throws Exception {
        return mvc.perform(request.header("X-User-Id", id).header("X-User-Role", role));
    }

    private ResultActions send(long id, String role, AbstractMockHttpServletRequestBuilder<?> request, String json)
            throws Exception {
        return as(id, role, request.contentType(MediaType.APPLICATION_JSON).content(json));
    }

    private long rex() throws Exception {
        send(7, "OWNER", post("/api/animals"), REX).andExpect(status().isCreated());
        return animals.findAll().get(0).id;
    }

    @Test
    void leProprietaireGereSonAnimal() throws Exception {
        long id = rex();
        mvc.perform(get("/api/animals/" + id)).andExpect(status().isOk())
                .andExpect(jsonPath("$.ownerId").value(7)).andExpect(jsonPath("$.espece").value("chien"));
        send(7, "OWNER", put("/api/animals/" + id), REX.replace("Rex", "Milo")).andExpect(jsonPath("$.nom").value("Milo"));
        as(7, "OWNER", delete("/api/animals/" + id)).andExpect(status().isNoContent());
        mvc.perform(get("/api/animals/" + id)).andExpect(status().isNotFound());
    }

    @Test
    void personneNeToucheALAnimalDUnAutre() throws Exception {
        long id = rex();
        send(8, "OWNER", put("/api/animals/" + id), REX).andExpect(status().isForbidden());
        as(8, "OWNER", delete("/api/animals/" + id)).andExpect(status().isForbidden());
        as(8, "OWNER", multipart("/api/animals/" + id + "/photos").file(image("image/png"))).andExpect(status().isForbidden());
        as(8, "OWNER", get("/api/animals")).andExpect(jsonPath("$", hasSize(0)));
        send(8, "SITTER", post("/api/animals"), REX).andExpect(status().isForbidden());
        as(1, "ADMIN", get("/api/animals")).andExpect(jsonPath("$", hasSize(1)));
        as(1, "ADMIN", delete("/api/animals/" + id)).andExpect(status().isNoContent());
    }

    @Test
    void refuseUnFormulaireInvalide() throws Exception {
        for (String json : new String[] {REX.replace("Rex", " "), REX.replace("chien", "dragon"),
                REX.replace("12.5", "-1"), REX.replace("{", "{\"dateNaissance\":\"2999-01-01\",")}) {
            send(7, "OWNER", post("/api/animals"), json).andExpect(status().isBadRequest());
        }
    }

    @Test
    void ajouteAfficheEtSupprimeUnePhoto() throws Exception {
        long id = rex();
        String url = "/api/animals/" + id + "/photos";
        as(7, "OWNER", multipart(url).file(image("text/html"))).andExpect(status().isBadRequest());
        for (int i = 0; i < AnimalService.MAX_PHOTOS; i++) {
            as(7, "OWNER", multipart(url).file(image("image/png"))).andExpect(status().isCreated());
        }
        as(7, "OWNER", multipart(url).file(image("image/png"))).andExpect(status().isConflict());

        long photo = photos.refs(java.util.List.of(id)).get(0).photoId();
        mvc.perform(get(url + "/" + photo)).andExpect(content().contentType("image/png"))
                .andExpect(content().bytes(new byte[] {1, 2, 3}))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"));
        as(7, "OWNER", delete(url + "/" + photo)).andExpect(status().isNoContent());
        as(7, "OWNER", get("/api/animals")).andExpect(jsonPath("$[0].photos", hasSize(AnimalService.MAX_PHOTOS - 1)));
        as(7, "OWNER", delete("/api/animals/" + id)).andExpect(status().isNoContent());
    }

    private static MockMultipartFile image(String type) {
        return new MockMultipartFile("photo", "rex", type, new byte[] {1, 2, 3});
    }
}
