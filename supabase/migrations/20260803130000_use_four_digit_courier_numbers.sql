-- Les nouvelles séquences utilisent quatre chiffres : 0001, 0002, etc.
-- Le compteur existant est préservé afin d'éviter tout doublon dans une base déjà alimentée.
update public.numbering_sequences
set pad_length = 4
where pad_length <> 4;
