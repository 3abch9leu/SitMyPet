package tn.esprit.sitmypet.announcement;

import io.swagger.v3.oas.annotations.OpenAPIDefinition;
import io.swagger.v3.oas.annotations.enums.SecuritySchemeType;
import io.swagger.v3.oas.annotations.info.Info;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.security.SecurityScheme;
import io.swagger.v3.oas.annotations.servers.Server;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.openfeign.EnableFeignClients;

@SpringBootApplication
@EnableFeignClients
// Serveur "/" : dans le Swagger de la passerelle, les essais passent par la passerelle, avec le jeton.
@OpenAPIDefinition(info = @Info(title = "announcement-service"), servers = @Server(url = "/"),
        security = @SecurityRequirement(name = "jwt"))
@SecurityScheme(name = "jwt", type = SecuritySchemeType.HTTP, scheme = "bearer", bearerFormat = "JWT")
public class AnnouncementServiceApplication {
    public static void main(String[] args) {
        SpringApplication.run(AnnouncementServiceApplication.class, args);
    }
}
