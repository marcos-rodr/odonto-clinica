package br.uema.odonto;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class OdontoApplication {
    public static void main(String[] args) {
        SpringApplication.run(OdontoApplication.class, args);
    }
}
