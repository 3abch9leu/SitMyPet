package tn.esprit.sitmypet.template;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest(properties = {"eureka.client.enabled=false", "spring.cloud.config.enabled=false"})
@AutoConfigureMockMvc
@ActiveProfiles("h2")
class ExampleControllerTest {

    @Autowired
    MockMvc mvc;
    @Autowired
    ExampleRepository repository;

    @Test
    void creeModifiePuisSupprime() throws Exception {
        mvc.perform(post("/api/examples").contentType(MediaType.APPLICATION_JSON).content("{\"nom\":\"Rex\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.nom").value("Rex"));
        Long id = repository.findAll().get(0).getId();

        mvc.perform(put("/api/examples/" + id).contentType(MediaType.APPLICATION_JSON).content("{\"nom\":\"Milo\"}"))
                .andExpect(status().isOk());
        mvc.perform(get("/api/examples/" + id)).andExpect(jsonPath("$.nom").value("Milo"));

        mvc.perform(delete("/api/examples/" + id)).andExpect(status().isNoContent());
        mvc.perform(get("/api/examples/" + id))
                .andExpect(status().isNotFound())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON));
    }

    @Test
    void refuseUnNomVide() throws Exception {
        mvc.perform(post("/api/examples").contentType(MediaType.APPLICATION_JSON).content("{\"nom\":\"\"}"))
                .andExpect(status().isBadRequest());
    }
}
