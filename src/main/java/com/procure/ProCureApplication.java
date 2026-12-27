package com.procure;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class ProCureApplication {
    public static void main(String[] args) {
        SpringApplication.run(ProCureApplication.class, args);
    }
}
