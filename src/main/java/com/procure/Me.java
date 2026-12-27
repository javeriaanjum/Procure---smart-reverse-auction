package com.procure;

import java.util.Arrays;

public record Me(int id, String role, String name, String email, String csrf) {
    void require(String... roles) {
        if (!Arrays.asList(roles).contains(role))
            throw new ApiException(403, "FORBIDDEN", "Your role cannot do this");
    }

    boolean is(String r) { return role.equals(r); }
}
