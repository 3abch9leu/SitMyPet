package tn.esprit.sitmypet.announcement;

import java.time.Duration;
import java.util.Optional;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import tools.jackson.databind.JsonNode;

/**
 * API externe : OpenStreetMap (Nominatim) donne la position d'une adresse. La carte est un plus : en cas de panne,
 * l'annonce est publiée sans position. Règles du service : s'identifier, au plus 1 appel par seconde, garder le résultat.
 */
@Component
class Geocoder {

    record Position(double latitude, double longitude) {
    }

    private final RestClient http;
    private final String url;
    private long last;

    Geocoder(@Value("${geocoding.url}") String url) {
        var factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(1));
        factory.setReadTimeout(Duration.ofSeconds(3));
        this.url = url;
        this.http = RestClient.builder().requestFactory(factory)
                .defaultHeader("User-Agent", "SitMyPet-ESPRIT/1.0 (projet étudiant)").build();
    }

    Optional<Position> find(String adresse) {
        if (url.isBlank()) {
            return Optional.empty();
        }
        try {
            waitTurn();
            JsonNode found = http.get().uri(url + "?format=jsonv2&limit=1&countrycodes=tn&q={q}", adresse)
                    .retrieve().body(JsonNode.class);
            // « state » = un gouvernorat entier : son centre peut être à 10 km de la garde, mieux vaut ne rien montrer.
            if (found == null || found.isEmpty() || "state".equals(found.get(0).path("addresstype").asString(""))) {
                return Optional.empty();
            }
            return Optional.of(new Position(round(found.get(0).get("lat").asString()),
                    round(found.get(0).get("lon").asString())));
        } catch (RuntimeException e) {
            LoggerFactory.getLogger(Geocoder.class).warn("Position introuvable : {}", e.toString());
            return Optional.empty();
        }
    }

    // shortcut: limite par instance ; avec plusieurs instances, passer par une file commune.
    private synchronized void waitTurn() {
        long wait = last + 1000 - System.currentTimeMillis();
        if (wait > 0) {
            try {
                Thread.sleep(wait);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        }
        last = System.currentTimeMillis();
    }

    /** Deux décimales, soit environ 1 km : on ne montre jamais la maison exacte. */
    private static double round(String value) {
        return Math.round(Double.parseDouble(value) * 100) / 100.0;
    }
}
