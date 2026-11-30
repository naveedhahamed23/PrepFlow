package com.prepflow.security.jwt;

import com.prepflow.user.UserRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.*;
import java.io.IOException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {
    private static final Logger logger = LoggerFactory.getLogger(JwtAuthenticationFilter.class);
    private final JwtService jwt; private final UserRepository users;
    public JwtAuthenticationFilter(JwtService jwt, UserRepository users) { this.jwt = jwt; this.users = users; }
    @Override protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain) throws ServletException, IOException {
        String header = request.getHeader("Authorization");
        if (header != null && header.startsWith("Bearer ")) {
            String token = header.substring(7);
            if (!jwt.isValid(token)) {
                logger.warn("JWT authentication rejected for {}: token validation failed", request.getRequestURI());
            } else if (SecurityContextHolder.getContext().getAuthentication() == null) {
                String userId = jwt.extractUserId(token);
                var user = users.findById(userId);
                if (user.isEmpty()) {
                    logger.warn("JWT authentication rejected for {}: subject has no matching user", request.getRequestURI());
                } else {
                    var account = user.get();
                    String role = account.getRole() == null ? "STUDENT" : account.getRole().toUpperCase();
                    var auth = new UsernamePasswordAuthenticationToken(userId, null, java.util.List.of(new SimpleGrantedAuthority("ROLE_" + role)));
                    auth.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                    SecurityContextHolder.getContext().setAuthentication(auth);
                    logger.info("JWT authenticated request for {}", request.getRequestURI());
                }
            }
        }
        chain.doFilter(request, response);
    }
}
