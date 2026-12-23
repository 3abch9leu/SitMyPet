package tn.esprit.sitmypet.gateway;

import static org.assertj.core.api.Assertions.assertThat;

import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.crypto.MACSigner;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import com.sun.net.httpserver.HttpServer;
import java.net.InetSocketAddress;
import java.time.Instant;
import java.util.Date;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.SpringBootTest.WebEnvironment;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.reactive.server.WebTestClient;

@SpringBootTest(webEnvironment = WebEnvironment.RANDOM_PORT, properties = {
        "eureka.client.enabled=false", "spring.cloud.config.enabled=false", "JWT_SECRET=" + SecurityTest.SECRET})
class SecurityTest {

    static final String SECRET = "secret-de-test-de-plus-de-32-caracteres";
    static final AtomicInteger FAILURES = new AtomicInteger();
    static final HttpServer A = service("A");
    static final HttpServer B = service("B");

    @Value("${local.server.port}")
    int port;
    WebTestClient client;

    /** Faux service : répond son nom, le chemin et l'identité reçue. */
    static HttpServer service(String name) {
        try {
            var server = HttpServer.create(new InetSocketAddress("localhost", 0), 0);
            server.createContext("/", call -> {
                var h = call.getRequestHeaders();
                byte[] body = (name + " " + call.getRequestURI().getPath() + " " + h.getFirst("X-User-Id") + " "
                        + h.getFirst("X-User-Role")).getBytes();
                boolean fails = call.getRequestURI().getPath().endsWith("/500");
                if (fails) FAILURES.incrementAndGet();
                call.sendResponseHeaders(fails ? 500 : 200, body.length);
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
    static void instances(DynamicPropertyRegistry registry) {
        String base = "spring.cloud.discovery.client.simple.instances.";
        registry.add(base + "service-template[0].uri", () -> "http://localhost:" + A.getAddress().getPort());
        registry.add(base + "service-template[1].uri", () -> "http://localhost:" + B.getAddress().getPort());
        registry.add(base + "animal-service[0].uri", () -> "http://localhost:" + A.getAddress().getPort());
        registry.add(base + "article-service[0].uri", () -> "http://localhost:" + closedPort());
        registry.add(base + "article-service[1].uri", () -> "http://localhost:" + A.getAddress().getPort());
        registry.add(base + "dashboard-service[0].uri", () -> "http://localhost:" + A.getAddress().getPort());
    }

    static int closedPort() {
        try (var socket = new java.net.ServerSocket(0)) {
            return socket.getLocalPort();
        } catch (java.io.IOException e) {
            throw new java.io.UncheckedIOException(e);
        }
    }

    @BeforeEach
    void client() {
        client = WebTestClient.bindToServer().baseUrl("http://localhost:" + port).build();
    }

    @AfterAll
    static void stop() {
        A.stop(0);
        B.stop(0);
    }

    static String token(String role, String secret, int seconds) throws Exception {
        var jwt = new SignedJWT(new JWSHeader(JWSAlgorithm.HS256), new JWTClaimsSet.Builder()
                .subject("7").claim("role", role)
                .expirationTime(Date.from(Instant.now().plusSeconds(seconds))).build());
        jwt.sign(new MACSigner(secret));
        return "Bearer " + jwt.serialize();
    }

    int status(String path, String authorization) {
        return client.get().uri(path).headers(h -> {
            if (authorization != null) h.set("Authorization", authorization);
        }).exchange().returnResult(String.class).getStatus().value();
    }

    @Test
    void refuseSansJetonValide() throws Exception {
        assertThat(status("/api/examples", null)).isEqualTo(401);
        assertThat(status("/api/examples", token("OWNER", "un-autre-secret-de-plus-de-32-caracteres", 60))).isEqualTo(401);
        assertThat(status("/api/examples", token("OWNER", SECRET, -300))).isEqualTo(401);
        assertThat(status("/api/examples", token("OWNER", SECRET, 60))).isEqualTo(200);
    }

    @Test
    void lectureSansCompteMaisPasEcriture() {
        assertThat(status("/api/animals/1", null)).isEqualTo(200);
        assertThat(status("/api/animals/1/photos/2", null)).isEqualTo(200);
        assertThat(status("/api/animals", null)).isEqualTo(401);
        assertThat(status("/api/announcements/manage", null)).isEqualTo(401);
        client.delete().uri("/api/animals/1").exchange().expectStatus().isUnauthorized();
    }

    @Test
    void reserveAuxAdmins() throws Exception {
        assertThat(status("/api/dashboard/stats", token("OWNER", SECRET, 60))).isEqualTo(403);
        assertThat(status("/api/dashboard/stats", token("ADMIN", SECRET, 60))).isEqualTo(200);
        assertThat(status("/actuator/refresh", null)).isEqualTo(401);
    }

    @Test
    void transmetLIdentiteVerifieeEtEffaceLaFausse() throws Exception {
        client.get().uri("/api/examples").header("Authorization", token("OWNER", SECRET, 60))
                .header("X-User-Id", "1").header("X-User-Role", "ADMIN").exchange()
                .expectBody(String.class).value(body -> assertThat(body).endsWith("/api/examples 7 OWNER"));
        client.get().uri("/api/animals/1").header("X-User-Id", "1").header("X-User-Role", "ADMIN").exchange()
                .expectBody(String.class).value(body -> assertThat(body).endsWith("/api/animals/1 null null"));
    }

    @Test
    void leNavigateurPeutLireUn401() {
        client.get().uri("/api/examples").header("Origin", "http://localhost:4200").exchange()
                .expectStatus().isUnauthorized()
                .expectHeader().valueEquals("Access-Control-Allow-Origin", "http://localhost:4200");
        client.options().uri("/api/examples").header("Origin", "http://localhost:4200")
                .header("Access-Control-Request-Method", "POST")
                .header("Access-Control-Request-Headers", "authorization").exchange().expectStatus().isOk();
    }

    @Test
    void swaggerDeChaqueServicePasseParLaPasserelle() {
        client.get().uri("/docs/animal-service").exchange().expectStatus().isOk()
                .expectBody(String.class).value(body -> assertThat(body).contains("/v3/api-docs"));
        assertThat(status("/v3/api-docs/swagger-config", null)).isEqualTo(200);
    }

    @Test
    void uneInstanceArreteeNeCassePasLaLecture() {
        for (int i = 0; i < 4; i++) {
            assertThat(status("/api/articles", null)).isEqualTo(200);
        }
    }

    @Test
    void neRepetePasUneErreurDuService() {
        FAILURES.set(0);
        assertThat(status("/api/animals/500", null)).isEqualTo(500);
        assertThat(FAILURES.get()).isEqualTo(1);
    }

    @Test
    void repartitAuHasardEntreLesDeuxInstances() throws Exception {
        String token = token("OWNER", SECRET, 60);
        var order = new StringBuilder();
        for (int i = 0; i < 40; i++) {
            order.append(client.get().uri("/api/examples").header("Authorization", token).exchange()
                    .expectBody(String.class).returnResult().getResponseBody().charAt(0));
        }
        assertThat(order.toString()).contains("A", "B");
        // Round Robin alternerait toujours : ABAB...
        assertThat(order.toString()).containsAnyOf("AA", "BB");
    }
}
