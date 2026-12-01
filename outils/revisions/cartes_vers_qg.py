#!/usr/bin/env python3
"""Convertit un fichier de flashcards (le même que pour les paquets Anki) au format de l'onglet Révisions du QG.
Entrée : <fichier>.py avec COURS = "..." et CARTES = [("<Cours> · <thème>", "recto", "verso"), ...]
         (texte à trous : recto avec {{c1::mot}} et verso vide ou complément).
Sortie : <fichier>-qg.json = {"id": "cartes-<nom>-abm1", "doc": {type:"cartes", titre, matiere, ordre, source, cartes:[{t,r,v}]}}
Usage : python3 cartes_vers_qg.py <fichier.py> <nom> <matière> <ordre>
Aucun contenu de cours n'est rangé dans ce dépôt public : le fichier de cartes reste sur l'ordinateur de travail.
"""
import importlib.util, json, re, sys, time
from pathlib import Path

TROU = re.compile(r"\{\{c\d+::(.*?)(?:::(.*?))?\}\}")


def theme(t):
    cours, _, sujet = t.rpartition("·")
    sujet = sujet.strip()
    sujet = sujet[:1].upper() + sujet[1:]
    return (cours.strip() + " · " + sujet) if cours else sujet


def carte(t, recto, verso):
    if "{{c" not in recto:
        return {"t": theme(t), "r": recto, "v": verso}
    reponses = [m.group(1) for m in TROU.finditer(recto)]
    question = TROU.sub(lambda m: "[" + (m.group(2) or "…") + "]", recto)
    reponse = " · ".join(reponses) + ((" — " + verso) if verso else "")
    return {"t": theme(t), "r": question, "v": reponse}


if __name__ == "__main__":
    src, nom, matiere, ordre = Path(sys.argv[1]), sys.argv[2], sys.argv[3], int(sys.argv[4])
    spec = importlib.util.spec_from_file_location("cartes", src)
    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
    cartes = [carte(*c) for c in m.CARTES]
    rectos = [c["r"] for c in cartes]
    assert len(rectos) == len(set(rectos)), "recto en double"
    doc = {"type": "cartes", "titre": "Flashcards : " + m.COURS, "matiere": matiere, "ordre": ordre,
           "source": "%d cartes tirées des fiches du cours. Les cartes « À revoir » restent marquées sur ton appareil." % len(cartes),
           "cartes": cartes, "majLe": int(time.time() * 1000)}
    sortie = src.with_name(src.stem + "-qg.json")
    sortie.write_text(json.dumps({"id": "cartes-%s-abm1" % nom, "doc": doc}, ensure_ascii=False), encoding="utf-8")
    print(sortie, len(cartes), "cartes", len(json.dumps(doc, ensure_ascii=False)), "octets")
