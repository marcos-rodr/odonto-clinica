package br.uema.odonto.domain.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "procedimentos")
public class Procedimento {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(nullable = false, length = 150)
    private String nome;

    @Column(name = "quantidade_periodos", nullable = false)
    private Integer quantidadePeriodos;

    public Integer getId() { return id; }
    public void setId(Integer id) { this.id = id; }
    public String getNome() { return nome; }
    public void setNome(String nome) { this.nome = nome; }
    public Integer getQuantidadePeriodos() { return quantidadePeriodos; }
    public void setQuantidadePeriodos(Integer quantidadePeriodos) { this.quantidadePeriodos = quantidadePeriodos; }
}
