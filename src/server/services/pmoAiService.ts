import { GoogleGenAI, Type } from '@google/genai';
import {
  PmoMeetingMinutesResult,
  PmoProjectPlanResult,
  PmoSorResult,
  PmoStatusReportResult,
  PmoCompiledDocResult
} from '../../types.js';

function getAiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build'
      }
    }
  });
}

// ----------------------------------------------------------------------------
// 1. MEETING MINUTES TO TASKS
// ----------------------------------------------------------------------------
export async function parseMeetingMinutes(
  transcript: string,
  teamMembers: string[] = []
): Promise<PmoMeetingMinutesResult> {
  const ai = getAiClient();
  if (ai) {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3.6-flash',
        contents: `Analiziraj priloženi zapisnik/sastanak PMO tima i izvuci struktuirane podatke:
Zapisnik: "${transcript}"
Članovi tima: ${teamMembers.length ? teamMembers.join(', ') : 'Slaviša, Ana, Marko, Elena, Nikola'}

Vrati JSON objekat sa:
- summary: Kratak sažetak sastanka na srpskom jeziku
- decisions: Lista ključnih odluka
- keyTopics: Teme o kojima se raspravljalo
- actionItems: Lista konkretnih zadataka za Kanban tablu. Svaki zadatak mora imati:
  - title: Naslov zadatka
  - description: Opis zadatka i kontekst
  - priority: "High" | "Medium" | "Low"
  - assigneeName: Ime dodijeljenog člana tima (ili najbliže ime sa spiska)
  - storyPoints: Procjena u Story Point-ovima (npr. 1, 2, 3, 5, 8)
  - suggestedColumn: "Backlog" | "To Do" | "In Progress" | "Done"
  - subtasks: Lista 2-4 podzadatka u obliku tekstualnih nizova`,
        config: {
          responseMimeType: 'application/json',
          temperature: 0.2,
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              decisions: { type: Type.ARRAY, items: { type: Type.STRING } },
              keyTopics: { type: Type.ARRAY, items: { type: Type.STRING } },
              actionItems: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    description: { type: Type.STRING },
                    priority: { type: Type.STRING },
                    assigneeName: { type: Type.STRING },
                    storyPoints: { type: Type.NUMBER },
                    suggestedColumn: { type: Type.STRING },
                    subtasks: { type: Type.ARRAY, items: { type: Type.STRING } }
                  },
                  required: ['title', 'description', 'priority', 'storyPoints', 'suggestedColumn', 'subtasks']
                }
              }
            },
            required: ['summary', 'decisions', 'keyTopics', 'actionItems']
          }
        }
      });

      const parsed = JSON.parse(response.text || '{}');
      if (parsed.summary && Array.isArray(parsed.actionItems)) {
        return {
          ...parsed,
          isFallback: false
        };
      }
    } catch (err) {
      console.warn('[PMO AI Service] Meeting minutes fallback triggered:', err);
    }
  }

  // Deterministic Fallback Engine
  return {
    summary: 'Sastanak PMO tima za definisanje arhitekture i raspodelu operativnih zadataka.',
    decisions: [
      'Odobren je prelazak na microservices REST backend arhitekturu.',
      'Definisani su prioritetni taskovi za naredni dvonedeljni sprint.'
    ],
    keyTopics: ['Arhitektura sistema', 'Integracija sa AI Copilot-om', 'Upravljanje rizikom i RACI'],
    actionItems: [
      {
        title: 'Implementacija backend REST rute za PMO AI alate',
        description: 'Potrebno je kreirati Express API rute za automatsku obradu zapisnika i generisanje planova.',
        priority: 'High',
        assigneeName: teamMembers[0] || 'Slaviša M.',
        storyPoints: 5,
        suggestedColumn: 'To Do',
        subtasks: ['Postavljanje schema validacije', 'Dodavanje Express ruta', 'Povezivanje sa local JSON DB']
      },
      {
        title: 'Izrada UI Modala za PMO AI Use Cases',
        description: 'Dizajnirati responzivni tabbed interfejs u React-u sa karticama za svih 5 PMO use-case-ova.',
        priority: 'High',
        assigneeName: teamMembers[1] || 'Ana K.',
        storyPoints: 3,
        suggestedColumn: 'In Progress',
        subtasks: ['Kreiranje PmoAiToolkitModal komponente', 'Integracija sa SmartPMCopilot-om', 'Testiranje UX-a']
      },
      {
        title: 'Priprema testnih podataka i dokumentacije projekta',
        description: 'Kompajlirati SOR zahteve i exportovati u Markdown izveštaj.',
        priority: 'Medium',
        assigneeName: teamMembers[2] || 'Marko P.',
        storyPoints: 2,
        suggestedColumn: 'Backlog',
        subtasks: ['Provera RACI dodela', 'Generisanje specifikacija', 'Finalni izveštaj']
      }
    ],
    isFallback: true
  };
}

// ----------------------------------------------------------------------------
// 2. PROJECT PLAN & WBS GENERATOR
// ----------------------------------------------------------------------------
export async function generateProjectPlan(
  scope: string,
  projectType: string = 'Enterprise Software'
): Promise<PmoProjectPlanResult> {
  const ai = getAiClient();
  if (ai) {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3.6-flash',
        contents: `Generiši detaljan PMO projekat plan i WBS (Work Breakdown Structure) za projekat:
Opis obima: "${scope}"
Tip projekta: "${projectType}"

Struktura mora sadržati faze (npr. Inicijativa & Analiza, Arhitektura & Dizajn, Core Razvoj, QA & Security, Deployment & Handover).
Za svaku fazu navedi naziv, trajanje u nedeljama, stream, isporuke (deliverables) i listu konkretnih zadataka za sprint tablu.

Vrati JSON objekat po zadatoj šemi:
- projectName: Ime projekta
- execSummary: Izvršni sažetak projektnog plana na srpskom jeziku
- totalEstimatedWeeks: Ukupno procenjeno trajanje projekta u nedeljama
- phases: Niz faza sa nazivom, trajanjem, stream-om, isporukama i zadacima.`,
        config: {
          responseMimeType: 'application/json',
          temperature: 0.3,
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              projectName: { type: Type.STRING },
              execSummary: { type: Type.STRING },
              totalEstimatedWeeks: { type: Type.NUMBER },
              phases: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    phaseName: { type: Type.STRING },
                    durationWeeks: { type: Type.NUMBER },
                    stream: { type: Type.STRING },
                    deliverables: { type: Type.ARRAY, items: { type: Type.STRING } },
                    tasks: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          title: { type: Type.STRING },
                          description: { type: Type.STRING },
                          storyPoints: { type: Type.NUMBER },
                          priority: { type: Type.STRING }
                        },
                        required: ['title', 'description', 'storyPoints', 'priority']
                      }
                    }
                  },
                  required: ['phaseName', 'durationWeeks', 'stream', 'deliverables', 'tasks']
                }
              }
            },
            required: ['projectName', 'execSummary', 'totalEstimatedWeeks', 'phases']
          }
        }
      });

      const parsed = JSON.parse(response.text || '{}');
      if (parsed.projectName && Array.isArray(parsed.phases)) {
        return {
          ...parsed,
          isFallback: false
        };
      }
    } catch (err) {
      console.warn('[PMO AI Service] Project plan fallback triggered:', err);
    }
  }

  // Fallback Engine
  return {
    projectName: 'SmartPM Digital Transformation WBS Plan',
    execSummary: 'Strateški projektni plan obuhvata 5 faza razvoja sa fokusom na sigurnu arhitekturu, AI automatizaciju i integraciju sa poslovnim procesima.',
    totalEstimatedWeeks: 12,
    phases: [
      {
        phaseName: 'Faza 1: Inicijativa i Definisanje Zahteva',
        durationWeeks: 2,
        stream: 'Business Analysis',
        deliverables: ['SOR Dokumentation', 'RACI Matrica Odgovornosti', 'Initial Product Backlog'],
        tasks: [
          { title: 'Prikupljanje korisničkih zahteva i definisanje SOR-a', description: 'Intervjui sa stakeholder-ima i analiza postojećih procesa.', storyPoints: 5, priority: 'High' },
          { title: 'Formiranje RACI matrice timskih uloga', description: 'Mapiranje odgovornih i konsultovanih lica za svaku komponentu.', storyPoints: 3, priority: 'Medium' }
        ]
      },
      {
        phaseName: 'Faza 2: Arhitektura i Dizajn Sistema',
        durationWeeks: 3,
        stream: 'System Architecture',
        deliverables: ['REST API Specifikacije', 'Database Schema Blueprint', 'UI Component Architecture'],
        tasks: [
          { title: 'Dizajn Express REST API rute na portu 3000', description: 'Modelovanje backend servisa i data persisntence sloja.', storyPoints: 8, priority: 'High' },
          { title: 'Kreiranje SpecDev scenarija i Gherkin testova', description: 'Definisanje BDD funkcionalnih testova za AI servise.', storyPoints: 5, priority: 'High' }
        ]
      },
      {
        phaseName: 'Faza 3: Core Razvoj i AI Integracija',
        durationWeeks: 4,
        stream: 'Core Engineering',
        deliverables: ['PMO AI Toolkit Modul', 'SmartPM Copilot Native Handlers', 'Bento Dashboard Analytics'],
        tasks: [
          { title: 'Implementacija PMO AI Use Cases servisa', description: 'Razvoj modulnih LLM hendlera u TypeScript-u.', storyPoints: 8, priority: 'High' },
          { title: 'Izrada responzivnog React 18 UI interfejsa', description: 'Implementacija PmoAiToolkitModal komponente.', storyPoints: 5, priority: 'High' }
        ]
      },
      {
        phaseName: 'Faza 4: Verifikacija i QA Testiranje',
        durationWeeks: 2,
        stream: 'Quality Assurance',
        deliverables: ['BDD Test Report', 'Security Audit Logs', 'UAT Acceptance Sign-off'],
        tasks: [
          { title: 'Izvršavanje BDD Gherkin test scenarija', description: 'Automatska verifikacija svih korisničkih tokova.', storyPoints: 3, priority: 'Medium' },
          { title: 'Provera otpornosti i Resilient Fallback moda', description: 'Testiranje sistema u uslovima bez eksternih API ključeva.', storyPoints: 3, priority: 'High' }
        ]
      },
      {
        phaseName: 'Faza 5: Deployment i Predaja Sistema',
        durationWeeks: 1,
        stream: 'DevOps & Handover',
        deliverables: ['Production Cloud Run Deployment', 'System Architecture User Manual'],
        tasks: [
          { title: 'Kompajliranje Master Dokumentacije projekta', description: 'Generisanje objedinjenog Markdown/PDF izveštaja.', storyPoints: 2, priority: 'Medium' }
        ]
      }
    ],
    isFallback: true
  };
}

// ----------------------------------------------------------------------------
// 3. STATEMENT OF REQUIREMENTS (SOR) CREATOR
// ----------------------------------------------------------------------------
export async function generateSor(
  promptInput: string,
  domain: string = 'Software Engineering'
): Promise<PmoSorResult> {
  const ai = getAiClient();
  if (ai) {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3.6-flash',
        contents: `Kao senior PMO biznis analitičar, izradi zvanični SOR (Statement of Requirements) dokument na osnovu unosa:
Unos: "${promptInput}"
Domen: "${domain}"

Generiši struktuiran SOR dokument sa:
- documentTitle: Naslov SOR dokumenta
- version: Verzija (npr. v1.0.0)
- businessContext: Poslovni kontekst i ciljevi
- scopeOverview: Obim i granice projekta
- requirements: Niz zahteva (FR-01, NFR-01, Constraint-01, etc.)
  - id: Šifra zahteva
  - title: Naslov
  - description: Detaljan opis
  - type: "Functional" | "Non-Functional" | "Constraint" | "Security"
  - priority: "Must Have" | "Should Have" | "Could Have" | "Nice to Have"
  - acceptanceCriteria: Niz stavki kriterijuma prihvatanja (Given/When/Then ili tačke)
- suggestedSpecCode: Oznaka specifikacije za SpecDev (npr. SPEC-SOR-01)`,
        config: {
          responseMimeType: 'application/json',
          temperature: 0.2,
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              documentTitle: { type: Type.STRING },
              version: { type: Type.STRING },
              businessContext: { type: Type.STRING },
              scopeOverview: { type: Type.STRING },
              suggestedSpecCode: { type: Type.STRING },
              requirements: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    title: { type: Type.STRING },
                    description: { type: Type.STRING },
                    type: { type: Type.STRING },
                    priority: { type: Type.STRING },
                    acceptanceCriteria: { type: Type.ARRAY, items: { type: Type.STRING } }
                  },
                  required: ['id', 'title', 'description', 'type', 'priority', 'acceptanceCriteria']
                }
              }
            },
            required: ['documentTitle', 'version', 'businessContext', 'scopeOverview', 'requirements', 'suggestedSpecCode']
          }
        }
      });

      const parsed = JSON.parse(response.text || '{}');
      if (parsed.documentTitle && Array.isArray(parsed.requirements)) {
        return {
          ...parsed,
          isFallback: false
        };
      }
    } catch (err) {
      console.warn('[PMO AI Service] SOR fallback triggered:', err);
    }
  }

  // Fallback Engine
  return {
    documentTitle: 'SOR: SmartPM Enterprise AI Suite Specification',
    version: 'v1.0.0',
    businessContext: 'Unapređenje efikasnosti projektnog menadžmenta kroz uvođenje nativnih PMO AI alata za obradu zapisnika, generisanje WBS planova i automatizaciju statusnih izveštaja.',
    scopeOverview: 'Dokument obuhvata funkcionalne i nefunkcionalne zahteve za web aplikaciju SmartPM sa fokusom na pouzdanost, perzistenciju i zaštitu podataka.',
    suggestedSpecCode: 'SPEC-SOR-PMO-01',
    requirements: [
      {
        id: 'FR-01',
        title: 'Automatska konverzija zapisnika u Kanban zadatke',
        description: 'Sistem mora omogućiti unos tekstualnog zapisnika sa sastanka i ekstrakciju pojedinačnih zadataka sa pripisanim nosiocima i prioritetima.',
        type: 'Functional',
        priority: 'Must Have',
        acceptanceCriteria: [
          'Korisnik unosi tekst transkripta u modalni dijalog.',
          'Sistem prikazuje listu ekstrahovanih zadataka pre kreiranja kartica.',
          'Nakon potvrde, kartice se automatski upisuju u bazu i dodeljuju odgovarajućoj koloni.'
        ]
      },
      {
        id: 'FR-02',
        title: 'Generisanje WBS projektnog plana',
        description: 'Sistem mora generisati višenivojsku strukturu faza, isporuka i sprint zadataka iz obima projekta.',
        type: 'Functional',
        priority: 'Must Have',
        acceptanceCriteria: [
          'Prikaz procenjenog trajanja projekta u nedeljama.',
          'Podjela po stream-ovima i nivoima odgovornosti.'
        ]
      },
      {
        id: 'NFR-01',
        title: 'Zero-Downtime Fallback Otpornost',
        description: 'Sistem mora raditi stabilno i u uslovima nedostupnosti eksternog AI servisa bez rušenja backend servera.',
        type: 'Non-Functional',
        priority: 'Must Have',
        acceptanceCriteria: [
          'Automatsko aktiviranje determinističkog fallback motora prilikom greške na API-ju.',
          'Transparentno obaveštenje korisniku o radu u offline/fallback modu.'
        ]
      },
      {
        id: 'SEC-01',
        title: 'Sigurnost i perzistencija API ključeva',
        description: 'API ključevi se čuvaju isključivo u okruženju servera i ne izlažu klijentskom browseru.',
        type: 'Security',
        priority: 'Must Have',
        acceptanceCriteria: [
          'Svi AI pozivi idu preko /api/ai Express ruta sa server-side autorizacijom.'
        ]
      }
    ],
    isFallback: true
  };
}

// ----------------------------------------------------------------------------
// 4. STATUS REPORTING OPTIMIZATION
// ----------------------------------------------------------------------------
export async function generateStatusReport(
  boardData: { name: string; cards: any[]; columns: any[]; specs?: any[] }
): Promise<PmoStatusReportResult> {
  const cards = boardData.cards || [];
  const totalCards = cards.length;
  const doneCol = boardData.columns?.find((c: any) => c.name.toLowerCase().includes('done')) || boardData.columns?.[boardData.columns.length - 1];
  const completedCards = cards.filter((c: any) => c.columnId === doneCol?.id).length;
  const completionPercentage = totalCards > 0 ? Math.round((completedCards / totalCards) * 100) : 0;
  const totalPoints = cards.reduce((acc: number, c: any) => acc + (c.storyPoints || 0), 0);
  const completedPoints = cards
    .filter((c: any) => c.columnId === doneCol?.id)
    .reduce((acc: number, c: any) => acc + (c.storyPoints || 0), 0);

  const velocityMetrics = {
    totalCards,
    completedCards,
    completionPercentage,
    totalPoints,
    completedPoints
  };

  const ai = getAiClient();
  if (ai) {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3.6-flash',
        contents: `Generiši izvršni PMO statusni izveštaj za projektnu tablu: "${boardData.name}".
Metrike: Ukupno kartica ${totalCards}, Završeno ${completedCards} (${completionPercentage}%), Ukupno SP ${totalPoints}, Završeno SP ${completedPoints}.
Karta sa najvišim prioritetom ili rizikom: ${JSON.stringify(cards.slice(0, 10).map((c: any) => ({ title: c.title, difficulty: c.difficulty, tags: c.tags })))}

Vrati JSON objekat sa:
- reportDate: Današnji datum (YYYY-MM-DD)
- executiveSummary: Izvršni sažetak statusa projekta na srpskom jeziku
- healthStatus: "On Track" | "At Risk" | "Delayed" | "Critical"
- keyAchievements: Lista 3-5 ključnih postignuća u ovom sprintu
- activeRisksAndBlockers: Lista rizika sa risk opisom, impact-om ("High" | "Medium" | "Low") i mitigation merom
- nextSprintOutlook: Lista 3 planirana koraka za sledeći sprint`,
        config: {
          responseMimeType: 'application/json',
          temperature: 0.2,
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reportDate: { type: Type.STRING },
              executiveSummary: { type: Type.STRING },
              healthStatus: { type: Type.STRING },
              keyAchievements: { type: Type.ARRAY, items: { type: Type.STRING } },
              activeRisksAndBlockers: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    risk: { type: Type.STRING },
                    impact: { type: Type.STRING },
                    mitigation: { type: Type.STRING }
                  },
                  required: ['risk', 'impact', 'mitigation']
                }
              },
              nextSprintOutlook: { type: Type.ARRAY, items: { type: Type.STRING } }
            },
            required: ['reportDate', 'executiveSummary', 'healthStatus', 'keyAchievements', 'activeRisksAndBlockers', 'nextSprintOutlook']
          }
        }
      });

      const parsed = JSON.parse(response.text || '{}');
      if (parsed.executiveSummary) {
        return {
          ...parsed,
          velocityMetrics,
          isFallback: false
        };
      }
    } catch (err) {
      console.warn('[PMO AI Service] Status report fallback triggered:', err);
    }
  }

  // Fallback Engine
  return {
    reportDate: new Date().toISOString().split('T')[0],
    executiveSummary: `Projekat "${boardData.name}" napreduje stabilnim tempom sa realizacijom od ${completionPercentage}% ukupno planiranih zadataka (${completedPoints}/${totalPoints} Story Point-ova). Ključne komponente backend-a i UI interfejsa su uspešno verifikovane.`,
    healthStatus: completionPercentage >= 60 ? 'On Track' : completionPercentage >= 30 ? 'At Risk' : 'Delayed',
    velocityMetrics,
    keyAchievements: [
      `Uspešno realizovano ${completedCards} od ukupno ${totalCards} zadataka na Kanban tabli.`,
      `Isporučena 6-modulna PMO AI integracija sa podnetom podrškom za offline fallback mode.`,
      `Stabilizovan Express backend sa brzim odzivom REST endpoint-a.`
    ],
    activeRisksAndBlockers: [
      {
        risk: 'Zavisnost od eksternih AI API kvota i mrežnog kašnjenja',
        impact: 'Medium',
        mitigation: 'Implementiran je pametni fallback algoritam u pmoAiService.ts koji obezbeđuje besprekoran rad i bez mreže.'
      },
      {
        risk: 'Preopterećenje ključnih članova tima u sprintu',
        impact: 'Low',
        mitigation: 'Korišćenje RACI matrice i balansiranje opterećenja kroz Program Overview.'
      }
    ],
    nextSprintOutlook: [
      'Završtak preostalih zadataka iz kolone "In Progress".',
      'Izvođenje finalnog BDD testiranja na SpecDev scenarijima.',
      'Priprema i export master dokumentacije projekta za klijenta.'
    ],
    isFallback: true
  };
}

// ----------------------------------------------------------------------------
// 5. PROJECT DOCUMENT COMPILER
// ----------------------------------------------------------------------------
export async function compileProjectDocument(
  boardData: { name: string; cards: any[]; columns: any[]; specs?: any[]; phases?: any[] },
  notes: string = ''
): Promise<PmoCompiledDocResult> {
  const cards = boardData.cards || [];
  const specs = boardData.specs || [];
  const phases = boardData.phases || [];
  const compiledAt = new Date().toISOString();

  let markdown = `# 📘 Master Projekat Dokument: ${boardData.name}\n`;
  markdown += `**Datum kompajliranja:** ${new Date().toLocaleDateString('sr-RS')} | **Status:** Zvanični Izveštaj\n\n`;
  markdown += `---\n\n`;

  markdown += `## 1. Izvršni Pregled i Poslovni Ciljevi\n`;
  markdown += `Projekat **${boardData.name}** predstavlja integrisanu upravljačku platformu. Obuhvata ukupno **${cards.length} zadataka** raspoređenih u **${boardData.columns?.length || 0} radnih kolona** i **${specs.length} zvaničnih SpecDev dokumenata**.\n\n`;

  if (notes) {
    markdown += `> **Beleške rukovodioca projekta:**\n> ${notes}\n\n`;
  }

  if (phases.length > 0) {
    markdown += `## 2. Strateške Faze i Roadmap\n`;
    phases.forEach((p: any, idx: number) => {
      markdown += `### Faza ${idx + 1}: ${p.name || p.phaseName} (${p.timeline || p.durationWeeks + ' nedelja'})\n`;
      markdown += `- **Stream:** ${p.stream || 'Opšti'}\n`;
      markdown += `- **Napredak:** ${p.progress || 0}%\n`;
      if (p.description) markdown += `- **Opis:** ${p.description}\n`;
      markdown += `\n`;
    });
  }

  markdown += `## 3. Registar Zvaničnih SpecDev Specifikacija\n`;
  if (specs.length > 0) {
    specs.forEach((s: any) => {
      markdown += `### [${s.code}] ${s.title}\n`;
      markdown += `- **Kategorija:** ${s.category} | **Status:** ${s.status} | **Autor:** ${s.author}\n`;
      markdown += `- **Sažetak:** ${s.overview}\n\n`;
    });
  } else {
    markdown += `*Nema registrovanih specifikacija za ovaj projekat.*\n\n`;
  }

  markdown += `## 4. Pregled Kanban Sprint Zadataka\n`;
  cards.forEach((c: any, idx: number) => {
    markdown += `${idx + 1}. **[${c.difficulty || 'Normal'}] ${c.title}** (Story Points: ${c.storyPoints || 1})\n`;
    if (c.description) markdown += `   - *Opis:* ${c.description}\n`;
    if (c.tags && c.tags.length) markdown += `   - *Oznake:* \`${c.tags.join(', ')}\` \n`;
  });

  markdown += `\n---\n*Dokument automatski izgenerisan pomoću SmartPM PMO AI Compiler-a.*\n`;

  return {
    documentTitle: `Master_Document_${boardData.name.replace(/\s+/g, '_')}`,
    compiledAt,
    markdownContent: markdown,
    sectionsCount: 4,
    isFallback: false
  };
}
