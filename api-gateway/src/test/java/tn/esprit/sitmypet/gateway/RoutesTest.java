package tn.esprit.sitmypet.gateway;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.cloud.gateway.route.Route;
import org.springframework.cloud.gateway.route.RouteLocator;

@SpringBootTest(properties = {"eureka.client.enabled=false", "spring.cloud.config.enabled=false",
        "JWT_SECRET=" + SecurityTest.SECRET})
class RoutesTest {

    @Autowired
    RouteLocator routes;

    @Test
    void chaqueServiceAUneRouteLoadBalancee() {
        var found = routes.getRoutes().collectList().block();

        assertThat(found).extracting(Route::getId).contains(
                "user-service", "animal-service", "article-service", "announcement-service", "booking-service",
                "payment-service", "dashboard-service", "messaging-service", "notification-service");
        assertThat(found).allSatisfy(r -> assertThat(r.getUri()).hasToString("lb://" + r.getId()));
    }
}
