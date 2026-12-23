package tn.esprit.sitmypet.config;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.cloud.config.server.environment.EnvironmentRepository;

@SpringBootTest
class SharedConfigTest {

    @Autowired
    EnvironmentRepository repository;

    @Test
    void chaqueServiceRecoitLaConfigurationCommune() {
        var sources = repository.findOne("animal-service", "default", null).getPropertySources();

        assertThat(sources).isNotEmpty();
        assertThat(sources.get(0).getSource().toString()).contains("eureka.client.service-url.defaultZone");
    }
}
