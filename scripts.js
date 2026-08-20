// ==========================================================================
// 1. CONTROLE DE LICENÇA E ACESSO
// ==========================================================================
const CHAVES_VALIDAS = ["SINTAXE-2026-OK", "TESTE-AMIGO-01", "GASTO-PRO-2026"];

function verificarLicenca() {
    let licencaAtiva = localStorage.getItem('chave_licenca_gasto_foto');

    if (!CHAVES_VALIDAS.includes(licencaAtiva)) {
        const chaveInserida = prompt("🔐 Bem-vindo ao Gasto na Foto!\nPor favor, insira a sua chave de acesso:");

        if (CHAVES_VALIDAS.includes(chaveInserida)) {
            localStorage.setItem('chave_licenca_gasto_foto', chaveInserida);
            alert("✅ Licença ativada com sucesso!");
        } else {
            alert("❌ Chave inválida. Entre em contato para obter acesso.");
            document.body.innerHTML = `
                <div style="text-align: center; color: #ffffff; padding: 50px; font-family: sans-serif;">
                    <h2>🔒 Acesso Restrito</h2>
                    <p>Você precisa de uma chave válida para usar o aplicativo.</p>
                    <button onclick="location.reload()" style="padding: 10px 20px; background: #00f0ff; border: none; font-weight: bold; cursor: pointer; margin-top: 15px; border-radius: 8px;">Tentar Novamente</button>
                </div>
            `;
            return false;
        }
    }
    return true;
}

window.addEventListener('DOMContentLoaded', () => {
    verificarLicenca();
});

// ==========================================================================
// 2. VARIÁVEIS DE ESTADO (Acumuladores)
// ==========================================================================
let totalGasto = 0;
let quantidadeComprovantes = 0;
let historicoNotas = [];

// ==========================================================================
// 3. FUNÇÃO DE COMPRESSÃO DE IMAGEM PARA CELULARES (Reduz o peso da foto)
// ==========================================================================
function redimensionarImagem(arquivo, larguraMaxima = 1024) {
    return new Promise((resolve, reject) => {
        const leitor = new FileReader();
        leitor.readAsDataURL(arquivo);
        leitor.onload = (evento) => {
            const img = new Image();
            img.src = evento.target.result;
            img.onload = () => {
                const canvas = document.createElement('canvas');
                let largura = img.width;
                let altura = img.height;

                // Redimensiona mantendo a proporção original
                if (largura > larguraMaxima) {
                    altura = Math.round((altura * larguraMaxima) / largura);
                    largura = larguraMaxima;
                }

                canvas.width = largura;
                canvas.height = altura;

                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, largura, altura);

                // Exporta como JPEG leve com 70% de qualidade
                resolve(canvas.toDataURL('image/jpeg', 0.7));
            };
            img.onerror = (erro) => reject(erro);
        };
        leitor.onerror = (erro) => reject(erro);
    });
}

// ==========================================================================
// 4. LEITURA DE FOTO COM INTELIGÊNCIA ARTIFICIAL
// ==========================================================================
async function lerFoto(event) {
    if (!localStorage.getItem('chave_licenca_gasto_foto')) {
        alert("Licença necessária para processar imagens.");
        return;
    }

    const arquivo = event.target.files[0];
    if (!arquivo) return;

    document.querySelector('.total-gasto').innerText = "Lendo nota...";

    try {
        // Redimensiona e comprime a foto tirada no celular para economizar recursos
        const imagemBase64 = await redimensionarImagem(arquivo, 1024);

        const promptIA = `
            Analise esta imagem de comprovante/nota fiscal (mesmo que esteja invertida ou de cabeça para baixo).
            Extraia os dados e responda EXCLUSIVAMENTE em formato JSON com a seguinte estrutura sem formatação markdown:
            {
                "estabelecimento": "Nome do local",
                "data": "DD/MM/AAAA",
                "itens": [
                    {"produto": "Nome do item", "qtd": "1 UN", "valor": 0.00}
                ],
                "totalNota": 0.00
            }
        `;

        // Chamada adaptada à API Puter.js
        const resposta = await puter.ai.chat(promptIA, imagemBase64);
        
        const textoLimpo = resposta.toString().replace(/```json|```/g, '').trim();
        const dadosNota = JSON.parse(textoLimpo);

        const valorRealNota = parseFloat(dadosNota.totalNota) || 0;

        totalGasto += valorRealNota;
        quantidadeComprovantes += 1;

        historicoNotas.push({
            id: quantidadeComprovantes,
            estabelecimento: dadosNota.estabelecimento || "Estabelecimento Não Identificado",
            data: dadosNota.data || new Date().toLocaleDateString('pt-BR'),
            itens: dadosNota.itens || [],
            acrescimo: 0,
            subtotalProdutos: valorRealNota,
            totalNota: valorRealNota
        });

        atualizarTela();

    } catch (erro) {
        console.error("Erro ao ler o comprovante:", erro);
        alert("Ocorreu um erro no servidor de IA ou a foto ficou muito pesada. Tente novamente.");
        atualizarTela();
    }
}

function atualizarTela() {
    const totalFormatado = totalGasto.toLocaleString('pt-BR', {
        style: 'currency',
        currency: 'BRL'
    });

    document.querySelector('.total-gasto').innerText = totalFormatado;

    const textoComprovantes = quantidadeComprovantes === 1 
        ? '1 comprovante lido' 
        : `${quantidadeComprovantes} comprovantes lidos`;

    document.querySelector('.comprovantes-lidos').innerText = textoComprovantes;
}

// ==========================================================================
// 5. EMISSÃO DO RELATÓRIO GERAL EM PDF
// ==========================================================================
function gerarRelatorioPDF() {
    if (historicoNotas.length === 0) {
        alert("Por favor, fotografe pelo menos um comprovante antes de gerar o relatório.");
        return;
    }

    let conteudoHTML = `
        <div style="font-family: Arial, sans-serif; padding: 20px; color: #22304a;">
            <h1 style="text-align: center; color: #0f766e; margin-bottom: 5px;">Relatório Geral de Gastos</h1>
            <p style="text-align: center; color: #6b7a94; font-size: 14px; margin-bottom: 20px;">
                Emitido em: ${new Date().toLocaleDateString('pt-BR')} às ${new Date().toLocaleTimeString('pt-BR')}
            </p>
            <hr style="border: 0; border-top: 1px solid #ccc; margin-bottom: 20px;" />
    `;

    historicoNotas.forEach((nota) => {
        conteudoHTML += `
            <div style="margin-bottom: 25px; border: 1px solid #cbd5e1; border-radius: 8px; padding: 15px; background-color: #fafafa;">
                <h3 style="color: #0f766e; margin-bottom: 8px;">
                    Nota #${nota.id} - ${nota.estabelecimento}
                </h3>
                <p style="font-size: 12px; color: #64748b; margin-bottom: 10px;">Data: ${nota.data}</p>
                
                <table style="width: 100%; border-collapse: collapse; font-size: 13px; margin-bottom: 10px;">
                    <thead>
                        <tr style="background-color: #0f766e; color: white;">
                            <th style="padding: 6px; text-align: left;">Item / Produto</th>
                            <th style="padding: 6px; text-align: center;">Qtd</th>
                            <th style="padding: 6px; text-align: right;">Valor</th>
                        </tr>
                    </thead>
                    <tbody>
        `;

        nota.itens.forEach(item => {
            conteudoHTML += `
                <tr style="border-bottom: 1px solid #eee;">
                    <td style="padding: 6px;">${item.produto}</td>
                    <td style="padding: 6px; text-align: center;">${item.qtd}</td>
                    <td style="padding: 6px; text-align: right;">R$ ${Number(item.valor).toFixed(2)}</td>
                </tr>
            `;
        });

        conteudoHTML += `
                    </tbody>
                </table>
                
                <div style="text-align: right; font-size: 14px; margin-top: 8px;">
                    <p style="color: #0f766e;">
                        <strong>SUBTOTAL DA NOTA: R$ ${nota.totalNota.toFixed(2)}</strong>
                    </p>
                </div>
            </div>
        `;
    });

    const totalGeralFormatado = totalGasto.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

    conteudoHTML += `
            <hr style="border: 0; border-top: 2px solid #0f766e; margin-top: 20px; margin-bottom: 15px;" />
            <div style="text-align: right; padding: 15px; background-color: #0f766e; color: white; border-radius: 8px;">
                <h2 style="margin: 0; font-size: 20px;">
                    TOTAL GERAL ACUMULADO: ${totalGeralFormatado}
                </h2>
                <p style="margin: 5px 0 0 0; font-size: 13px; opacity: 0.9;">
                    Total de Comprovantes: ${quantidadeComprovantes}
                </p>
            </div>
        </div>
    `;

    const elementoTemporario = document.createElement('div');
    elementoTemporario.innerHTML = conteudoHTML;

    const opcoesPDF = {
        margin: 10,
        filename: `Relatorio_Gastos_${new Date().toISOString().slice(0, 10)}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2 },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };

    html2pdf().set(opcoesPDF).from(elementoTemporario).save();
}