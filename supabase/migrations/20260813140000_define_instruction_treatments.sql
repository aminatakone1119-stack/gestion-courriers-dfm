-- Harmonise les actions existantes avec le traitement propre à chaque consigne.
update public.assignment_instruction_actions
set action_label = case instruction_code
  when 'POUR_INFORMATION' then 'Lecture enregistrée automatiquement'
  when 'URGENT' then 'Priorité appliquée automatiquement'
  when 'POUR_ATTRIBUTION' then 'Attribution enregistrée automatiquement'
  when 'A_CLASSER' then 'Confirmer le classement'
  when 'A_DIFFUSER' then 'Confirmer la diffusion'
  when 'A_REMETTRE_A_L_INTERESSE' then 'Confirmer la remise à l''intéressé'
  when 'MEN_PARLER' then 'Confirmer l''échange avec la Directrice'
  when 'ME_RAPPELER' then 'Confirmer le rappel'
  when 'POUR_ELEMENT_REPONSE' then 'Renseigner l''élément de réponse'
  when 'DISPOSITION_A_PRENDRE' then 'Décrire la disposition prise'
  when 'POUR_EXPLOITATION' then 'Renseigner le résultat de l''exploitation'
  when 'A_SUIVRE' then 'Renseigner le suivi effectué'
  when 'POUR_RENDRE_COMPTE' then 'Envoyer le compte rendu'
  when 'A_CORRIGER' then 'Décrire la correction effectuée'
  when 'ETUDE' then 'Renseigner le résultat de l''étude'
  when 'SYNTHESE' then 'Renseigner la synthèse'
  else 'Réaliser la consigne'
end,
requires_report = instruction_code in (
  'POUR_ELEMENT_REPONSE', 'DISPOSITION_A_PRENDRE', 'POUR_EXPLOITATION',
  'A_SUIVRE', 'POUR_RENDRE_COMPTE', 'A_CORRIGER', 'ETUDE', 'SYNTHESE'
);
