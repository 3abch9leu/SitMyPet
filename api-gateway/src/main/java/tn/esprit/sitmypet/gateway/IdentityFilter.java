package tn.esprit.sitmypet.gateway;

import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.http.HttpHeaders;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

/** Donne aux services l'utilisateur vérifié : X-User-Id et X-User-Role. Les valeurs envoyées par le client sont effacées. */
@Component
public class IdentityFilter implements GlobalFilter {

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        var anonymous = withHeaders(exchange, null);
        return exchange.getPrincipal()
                .ofType(JwtAuthenticationToken.class)
                .map(user -> withHeaders(exchange, user))
                .defaultIfEmpty(anonymous)
                .flatMap(chain::filter);
    }

    private ServerWebExchange withHeaders(ServerWebExchange exchange, JwtAuthenticationToken user) {
        return exchange.mutate().request(request -> request.headers((HttpHeaders headers) -> {
            headers.remove("X-User-Id");
            headers.remove("X-User-Role");
            if (user != null) {
                headers.set("X-User-Id", user.getToken().getSubject());
                headers.set("X-User-Role", user.getToken().getClaimAsString("role"));
            }
        })).build();
    }
}
