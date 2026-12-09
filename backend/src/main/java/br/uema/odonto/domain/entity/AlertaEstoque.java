package br.uema.odonto.domain.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "alertas_estoque")
public class AlertaEstoque {

    public enum StatusAlerta {
        ENVIADO, FALHOU, PENDENTE
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "insumo_id", nullable = false)
    private Insumo insumo;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "destinatario_id", nullable = false)
    private DestinatarioAlerta destinatario;

    @Column(name = "quantidade_disponivel", nullable = false, precision = 10, scale = 3)
    private BigDecimal quantidadeDisponivel;

    @Column(name = "quantidade_minima", nullable = false, precision = 10, scale = 3)
    private BigDecimal quantidadeMinima;

    @Column(name = "data_hora", updatable = false)
    private LocalDateTime dataHora = LocalDateTime.now();

    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private StatusAlerta status = StatusAlerta.PENDENTE;

    @Column(nullable = false)
    private Integer tentativas = 0;

    @Column(name = "ultima_tentativa")
    private LocalDateTime ultimaTentativa;

    @PrePersist
    protected void onCreate() {
        if (this.dataHora == null) this.dataHora = LocalDateTime.now();
        if (this.status == null) this.status = StatusAlerta.PENDENTE;
        if (this.tentativas == null) this.tentativas = 0;
    }

    public Integer getId() { return id; }
    public void setId(Integer id) { this.id = id; }
    public Insumo getInsumo() { return insumo; }
    public void setInsumo(Insumo insumo) { this.insumo = insumo; }
    public DestinatarioAlerta getDestinatario() { return destinatario; }
    public void setDestinatario(DestinatarioAlerta destinatario) { this.destinatario = destinatario; }
    public BigDecimal getQuantidadeDisponivel() { return quantidadeDisponivel; }
    public void setQuantidadeDisponivel(BigDecimal quantidadeDisponivel) { this.quantidadeDisponivel = quantidadeDisponivel; }
    public BigDecimal getQuantidadeMinima() { return quantidadeMinima; }
    public void setQuantidadeMinima(BigDecimal quantidadeMinima) { this.quantidadeMinima = quantidadeMinima; }
    public LocalDateTime getDataHora() { return dataHora; }
    public void setDataHora(LocalDateTime dataHora) { this.dataHora = dataHora; }
    public StatusAlerta getStatus() { return status; }
    public void setStatus(StatusAlerta status) { this.status = status; }
    public Integer getTentativas() { return tentativas; }
    public void setTentativas(Integer tentativas) { this.tentativas = tentativas; }
    public LocalDateTime getUltimaTentativa() { return ultimaTentativa; }
    public void setUltimaTentativa(LocalDateTime ultimaTentativa) { this.ultimaTentativa = ultimaTentativa; }
}
