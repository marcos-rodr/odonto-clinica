package br.uema.odonto.dto;

public record LoginResponse(
        String token,
        Integer id,
        String nome,
        String email,
        String perfil
) {}
