# ZanzaRadar Studio 🦟🎧

**ZanzaRadar Studio** è un'applicazione web avanzata in React e TypeScript per il monitoraggio acustico e il rilevamento in tempo reale delle zanzare. Progettata per essere utilizzata su Mac con schede audio ad alta definizione (come la **M-Audio AIR 192|4**) e microfoni a condensatore (come l'**AKG P120**).

---

## 🌟 Funzionalità Principali

- **📊 Spettrogramma Waterfall in Tempo Reale**:
  - Analisi ad alta risoluzione (FFT 4096) con visualizzazione delle frequenze da 0 a 1500 Hz.
  - Evidenziazione cromatica automatica della banda tipica del ronzio delle zanzare (350 Hz - 680 Hz) e linea di picco istantanea.

- **🎯 Radar Visivo Direzionale 360°**:
  - Indicatore radar tattico a 360° per mostrare l'azimuth presunto della sorgente sonora rilevata.
  - Generazione di "blip" radar luminosi con indicazione di distanza approssimativa e angolo di provenienza.

- **🔊 Allarme Acustico e Notifiche Push**:
  - Segnale acustico istantaneo al superamento della soglia (Sonar Ping, Chime Armonico, Allarme Tattico o Sweep Laser).
  - Notifiche push di sistema nel browser con dettagli su frequenza, specie identificata e azimuth.

- **🔬 Classificatore Acustico delle Specie**:
  - Identificazione automatica della specie basata sulla frequenza fondamentale del battito alare:
    - **Aedes albopictus** (Zanzara Tigre, ~585 Hz)
    - **Culex pipiens** (Zanzara Comune, ~490 Hz)
    - **Anopheles maculipennis** (Zanzara Anofele, ~410 Hz)
    - **Aedes aegypti** (~535 Hz)
    - **Culiseta annulata** (~365 Hz)

- **🗄️ Registro Rilevamenti & Database Locale**:
  - Salva automaticamente ogni rilevamento su database browser **IndexedDB** locale.
  - Include tabella consultabile, filtri per specie/ricerca, grafici statistici (distribuzione oraria e percentuale specie) ed esportazione in **CSV** e **JSON**.

- **🎛️ Pannello Configurazione & Soglie Sensibilità**:
  - Selezione del dispositivo audio d'ingresso.
  - Impostazione del guadagno software (Boost).
  - Regolazione della soglia di sensibilità dBFS (-80 dB a -20 dB) e durata minima ronzio anti-falsi positivi.
  - Preset rapido preconfigurato per M-Audio 192 + AKG P120.

- **🧪 Simulatore Acustico Integrato**:
  - Generatore di tono sintetico modulato con vibrato e armoniche superiori per testare la risposta dei filtri, gli allarmi e il radar anche in assenza di zanzare reali.

---

## 🛠️ Configurazione Consigliata Hardware (M-Audio 192 + AKG P120)

1. Collegare il microfono **AKG P120** all'ingresso XLR 1 della scheda **M-Audio AIR 192|4**.
2. Attivare l'alimentazione phantom **+48V** sulla scheda audio.
3. Regolare la manopola del gain sulla scheda M-Audio fino a ottenere un segnale pulito senza clip.
4. Aprire l'applicazione, cliccare su **"Soglie & M-Audio"** e applicare il **Preset M-Audio 192 + AKG P120**.
5. Cliccare su **"AVVIA ASCOLTO REALE"** e concedere i permessi al microfono.

---

## 💻 Requisiti Tecnici

- Browser moderno compatibile con Web Audio API e IndexedDB (Chrome, Safari, Firefox, Edge).
- Risoluzione minima consigliata: 1024x768.

---

*Sviluppato per il monitoraggio acustico professionale e domestico delle zanzare.*
