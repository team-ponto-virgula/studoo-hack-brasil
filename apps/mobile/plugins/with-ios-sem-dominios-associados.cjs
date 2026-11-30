// #148: o perfil de distribuição do TestFlight foi criado sem a capacidade Associated Domains, e o EAS só a sincroniza no
// portal da Apple com a sessão da App Store Connect. Sem ela, o build da loja falha na assinatura (foi o que derrubou o build 14).
// Enquanto o perfil não for refeito, o perfil `testflight` do eas.json liga STUDOO_IOS_DOMINIOS_ASSOCIADOS=desligado e o
// pacote sai sem `associatedDomains`, com os mesmos entitlements do build 13. No iPhone, os links dos e-mails abrem o site
// em vez do app até lá. O app.json continua declarando o domínio (o site publica a associação), e os outros perfis não mudam.
// 30/11: a capacidade foi ligada no identificador e o perfil refeito; nenhum perfil liga mais a variável, e o build do
// TestFlight sai com os domínios. O interruptor fica para o caso de um perfil novo sem a capacidade.
const DESLIGADO = 'desligado';

module.exports = function withIosSemDominiosAssociados(config) {
  if (process.env.STUDOO_IOS_DOMINIOS_ASSOCIADOS !== DESLIGADO || !config.ios?.associatedDomains) return config;
  const { associatedDomains: _semDominios, ...ios } = config.ios;
  return { ...config, ios };
};

module.exports.DESLIGADO = DESLIGADO;
