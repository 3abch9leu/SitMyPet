package tn.esprit.sitmypet.template;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.sun.net.httpserver.HttpServer;
import java.net.InetSocketAddress;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.cloud.circuitbreaker.resilience4j.Resilience4JCircuitBreakerFactory;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;

/** Un faux animal-service qui répond, ralentit ou tombe en panne. */
@SpringBootTest(properties = {"eureka.client.enabled=false", "spring.cloud.config.enabled=false"})
@AutoConfigureMockMvc
@ActiveProfiles("h2")
class AnimalClientTest {

    static final AtomicInteger CALLS = new AtomicInteger();
    static volatile int status = 200;
    static volatile int delay = 0;
    static final HttpServer ANIMALS = start();

    @Autowired
    MockMvc mvc;
    @Autowired
    Resilience4JCircuitBreakerFactory breakers;

    static HttpServer start() {
        try {
            var server = HttpServer.create(new InetSocketAddress("localhost", 0), 0);
            server.setExecutor(Executors.newCachedThreadPool());
            server.createContext("/api/animals/", call -> {
                CALLS.incrementAndGet();
                try {
                    Thread.sleep(delay);
                } catch (InterruptedException e) {
                    Thread.currentThread().interrupt();
                }
                byte[] body = "{\"id\":1,\"ownerId\":7,\"nom\":\"Rex\",\"espece\":\"chien\",\"race\":\"corgi\"}".getBytes();
                call.getResponseHeaders().set("Content-Type", "application/json");
                call.sendResponseHeaders(status, body.length);
                call.getResponseBody().write(body);
                call.close();
            });
            server.start();
            return server;
        } catch (java.io.IOException e) {
            throw new java.io.UncheckedIOException(e);
        }
    }

    @DynamicPropertySource
    static void address(DynamicPropertyRegistry registry) {
        registry.add("spring.cloud.discovery.client.simple.instances.animal-service[0].uri",
                () -> "http://localhost:" + ANIMALS.getAddress().getPort());
    }

    @BeforeEach
    void reset() {
        status = 200;
        delay = 0;
        CALLS.set(0);
        breakers.getCircuitBreakerRegistry().getAllCircuitBreakers().forEach(b -> b.reset());
    }

    @AfterAll
    static void stop() {
        ANIMALS.stop(0);
    }

    private void expect(String nom) throws Exception {
        mvc.perform(get("/api/examples/animal/1")).andExpect(status().isOk()).andExpect(jsonPath("$.nom").value(nom));
    }

    @Test
    void renvoieLAnimalDeLAutreService() throws Exception {
        expect("Rex");
    }

    @Test
    void unAnimalInconnuResteUn404EtNOuvrePasLeCircuit() throws Exception {
        status = 404;
        for (int i = 0; i < 8; i++) {
            mvc.perform(get("/api/examples/animal/1")).andExpect(status().isNotFound());
        }
        assertThat(CALLS.get()).isEqualTo(8);
    }

    @Test
    void unServiceTropLentDonneLaReponseDeRepli() throws Exception {
        delay = 4000;
        long start = System.nanoTime();
        expect("Animal indisponible pour le moment");
        assertThat((System.nanoTime() - start) / 1_000_000).isLessThan(3500);
    }

    @Test
    void enPanneLeCircuitSOuvreEtNAppellePlusLeService() throws Exception {
        status = 500;
        for (int i = 0; i < 12; i++) {
            expect("Animal indisponible pour le moment");
        }
        assertThat(CALLS.get()).isEqualTo(5);
    }
}
