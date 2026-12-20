import React from 'react';
import './legal.css';

const documents = {
  '/termos': {
    title: 'Termos de Uso',
    sections: [
      ['Sobre o VERTICAL', 'O VERTICAL é um serviço de navegação por vídeos curtos publicados em plataformas de terceiros. Ao acessar o site, você pode explorar o feed e selecionar temas.'],
      ['Conteúdo e direitos', 'Os vídeos, nomes e marcas pertencem aos respectivos titulares. A reprodução ocorre por meio dos serviços das plataformas de origem. Consulte as regras dessas plataformas ao interagir com seus conteúdos.'],
      ['Uso responsável', 'Use o site de forma lícita e respeite os direitos de outras pessoas. Não utilize o serviço para prejudicar terceiros ou interferir em seu funcionamento.'],
      ['Disponibilidade', 'O VERTICAL está em desenvolvimento. A disponibilidade dos vídeos depende das plataformas de origem e pode variar. Links e reproduções podem deixar de funcionar quando o conteúdo é removido ou restringido.'],
      ['Alterações', 'Estes termos podem ser atualizados conforme o serviço evoluir. A versão vigente ficará disponível nesta página.'],
    ],
  },
  '/privacidade': {
    title: 'Política de Privacidade',
    sections: [
      ['Dados tratados', 'Ao acessar o site, informações técnicas da conexão, como endereço IP e dados do navegador, podem ser processadas pelo serviço de hospedagem para entregar a página e manter sua operação. Os temas selecionados são usados no navegador para organizar o feed durante a sessão.'],
      ['Vídeos de terceiros', 'Ao carregar um vídeo incorporado, seu navegador se comunica com a plataforma que o disponibiliza. Ela pode tratar dados técnicos e utilizar cookies conforme suas próprias políticas. Consulte a política de privacidade da plataforma de origem.'],
      ['Finalidades', 'As informações são utilizadas para fornecer o site, apresentar vídeos e temas e manter o funcionamento do serviço. Caso recursos de conta sejam ativados no futuro, esta política será atualizada para explicar os dados envolvidos.'],
      ['Compartilhamento e conservação', 'A hospedagem e as plataformas de vídeo podem receber dados necessários à entrega de seus serviços. A conservação de registros técnicos depende dos serviços envolvidos e das obrigações aplicáveis.'],
      ['Seus direitos', 'Você pode solicitar informações sobre o tratamento de seus dados e exercer os direitos previstos na legislação aplicável, incluindo acesso e correção. As solicitações serão avaliadas conforme os requisitos legais.'],
      ['Atualizações', 'Esta política poderá ser atualizada para refletir mudanças no VERTICAL. A versão vigente ficará disponível nesta página.'],
    ],
  },
};

export default function LegalPage({ path }) {
  const document = documents[path];
  return (
    <main className="legal-page">
      <article className="legal-content">
        <a className="legal-back" href="/">← Voltar ao VERTICAL</a>
        <h1>{document.title}</h1>
        {document.sections.map(([heading, text]) => (
          <section key={heading}>
            <h2>{heading}</h2>
            <p>{text}</p>
          </section>
        ))}
        <nav aria-label="Documentos legais">
          <a href="/termos">Termos de Uso</a>
          <a href="/privacidade">Política de Privacidade</a>
        </nav>
      </article>
    </main>
  );
}
