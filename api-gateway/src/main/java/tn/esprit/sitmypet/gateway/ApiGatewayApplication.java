package tn.esprit.sitmypet.gateway;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.loadbalancer.annotation.LoadBalancerClient;

@SpringBootApplication
// Exercice du cours 5 : aléatoire pour un seul service, Round Robin (par défaut) pour les autres.
@LoadBalancerClient(name = "service-template", configuration = RandomLoadBalancing.class)
public class ApiGatewayApplication {
    public static void main(String[] args) {
        SpringApplication.run(ApiGatewayApplication.class, args);
    }
}
