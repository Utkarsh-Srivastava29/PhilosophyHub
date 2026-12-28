"""Writes data/seed.jsonl: hand-written argument maps of well-known arguments, validated against the schema.

This seed set fixes the output format and is used for tests and a first LoRA run. A larger training set
is built by annotating passages from the school-classifier corpus (see README).
"""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from argmap.schema import ArgumentMap  # noqa: E402

def m(thesis, nodes, edges):
    return {"thesis": thesis,
            "nodes": [{"id": i, "type": t, "text": x} for i, t, x in nodes],
            "edges": [{"source": s, "target": d, "relation": r} for s, d, r in edges]}

EXAMPLES = [
 ("I can doubt that I have a body, since I may be dreaming, and I can doubt the truths of mathematics, since a deceiving demon could mislead me. But I cannot doubt that I am doubting, and doubting is a kind of thinking. Therefore, I think, and so I exist. Someone may object that the 'I' is assumed rather than proved. In reply, all that is claimed is that there is thinking going on, and whatever thinks exists while it thinks.",
  m("I exist as long as I am thinking.",
    [("c1","claim","I cannot doubt that I am doubting."),("c2","claim","Doubting is a kind of thinking."),
     ("o1","objection","The 'I' is assumed rather than proved."),("r1","reply","Only the existence of thinking is claimed, and whatever thinks exists while it thinks.")],
    [("c1","thesis","supports"),("c2","c1","supports"),("o1","thesis","attacks"),("r1","o1","attacks")])),
 ("All our reasoning about matters of fact rests on cause and effect, and our knowledge of causes comes only from experience. Experience tells us what has happened, not what will happen. To infer the future from the past we must assume that nature is uniform, but that assumption can itself only be supported by past experience. So inductive inference cannot be justified by reason. One might object that induction has always worked. However, that argument is itself inductive and so begs the question.",
  m("Inductive inference cannot be justified by reason.",
    [("c1","claim","Reasoning about matters of fact rests on cause and effect, known only from experience."),("c2","claim","Inferring the future needs the assumption that nature is uniform."),("c3","claim","The uniformity of nature can only be supported by past experience, which is circular."),
     ("o1","objection","Induction has always worked."),("r1","reply","That defence is itself inductive and begs the question.")],
    [("c1","thesis","supports"),("c2","thesis","supports"),("c3","c2","supports"),("o1","thesis","attacks"),("r1","o1","attacks")])),
 ("If God exists and you believe, you gain an infinite reward; if God does not exist and you believe, you lose little. Since the possible gain is infinite and the possible loss finite, the rational choice is to believe in God. Critics point out that many rival gods could be wagered on, so the wager does not tell us which god to believe in. Others object that belief cannot be chosen at will.",
  m("It is rational to believe in God.",
    [("c1","claim","Believing gains an infinite reward if God exists and loses little if not."),("c2","claim","An infinite possible gain outweighs a finite possible loss."),
     ("o1","objection","Many rival gods could be wagered on, so the wager does not say which to believe in."),("o2","objection","Belief cannot be chosen at will.")],
    [("c1","thesis","supports"),("c2","thesis","supports"),("o1","thesis","attacks"),("o2","thesis","attacks")])),
 ("Is something pious because the gods love it, or do the gods love it because it is pious? If it is pious because the gods love it, piety is arbitrary and depends on divine whim. If the gods love it because it is pious, then piety is a standard independent of the gods. Either way, being loved by the gods cannot be what piety is. Euthyphro might reply that the gods' love is never arbitrary, but then he must say what grounds it, which brings back the second horn.",
  m("Piety cannot be defined as what the gods love.",
    [("c1","claim","If piety is whatever the gods love, it is arbitrary."),("c2","claim","If the gods love things because they are pious, piety is independent of the gods."),
     ("o1","objection","The gods' love is never arbitrary."),("r1","reply","Then something grounds their love, which is the second horn again.")],
    [("c1","thesis","supports"),("c2","thesis","supports"),("o1","c1","attacks"),("r1","o1","attacks")])),
 ("The right action is the one that produces the greatest happiness for the greatest number. Pleasure and the absence of pain are the only things desirable as ends, so the value of actions must lie in their consequences for happiness. It is objected that this doctrine is fit only for swine, since it makes pleasure the highest good. But humans are capable of higher pleasures of the intellect and feeling, which anyone who has known both prefers.",
  m("The right action is the one that produces the greatest happiness for the greatest number.",
    [("c1","claim","Pleasure and the absence of pain are the only things desirable as ends."),("o1","objection","Making pleasure the highest good is a doctrine fit only for swine."),("r1","reply","Humans have higher pleasures of intellect and feeling, preferred by anyone who knows both.")],
    [("c1","thesis","supports"),("o1","thesis","attacks"),("r1","o1","attacks")])),
 ("Without a common power to keep them in awe, men live in a condition of war of every man against every man. In such a condition there is no industry, no arts, no society, and life is solitary, poor, nasty, brutish and short. Hence it is reasonable for each person to give up the right to all things and submit to a sovereign. It may be objected that a sovereign with such power will abuse it. Yet the miseries of a sovereign's rule are small compared to the calamities of civil war.",
  m("It is reasonable for each person to give up the right to all things and submit to a sovereign.",
    [("c1","claim","Without a common power people live in a war of all against all."),("c2","claim","In that condition life is solitary, poor, nasty, brutish and short."),
     ("o1","objection","A sovereign with such power will abuse it."),("r1","reply","A sovereign's abuses are small compared to the calamities of civil war.")],
    [("c1","thesis","supports"),("c2","c1","supports"),("o1","thesis","attacks"),("r1","o1","attacks")])),
 ("Some things are within our power and some are not. Our opinions, desires and aversions are within our power; our bodies, reputation and property are not. We are disturbed not by things but by our judgments about them. Therefore we should concern ourselves only with what is within our power and accept the rest calmly. One might object that this makes us indifferent to injustice. But the Stoic still acts rightly; he only refuses to let his peace depend on outcomes he cannot control.",
  m("We should concern ourselves only with what is within our power and accept the rest calmly.",
    [("c1","claim","Only our opinions, desires and aversions are within our power."),("c2","claim","We are disturbed by our judgments about things, not by the things themselves."),
     ("o1","objection","This makes us indifferent to injustice."),("r1","reply","The Stoic still acts rightly but does not let peace depend on outcomes.")],
    [("c1","thesis","supports"),("c2","thesis","supports"),("o1","thesis","attacks"),("r1","o1","attacks")])),
 ("A person is free only when the will is determined by reason alone and not by inclination. An action has moral worth only if it is done from duty. Therefore the supreme principle of morality must be a categorical imperative: act only on maxims you could will to be universal laws. Critics object that this formula is empty and permits any consistent maxim. In response, the imperative also commands treating humanity always as an end and never merely as a means, which gives it content.",
  m("The supreme principle of morality is a categorical imperative to act only on universalizable maxims.",
    [("c1","claim","Freedom means the will is determined by reason alone."),("c2","claim","An action has moral worth only if done from duty."),
     ("o1","objection","The formula is empty and permits any consistent maxim."),("r1","reply","The imperative also requires treating humanity always as an end, which gives it content.")],
    [("c1","thesis","supports"),("c2","thesis","supports"),("o1","thesis","attacks"),("r1","o1","attacks")])),
 ("We have no idea that is not derived from some prior impression. When we examine the mind we find only a bundle of perceptions succeeding one another, and never a simple, continuing self. So the self is nothing but a bundle of perceptions. It may be said that we feel our identity intimately at every moment. However, when I enter most intimately into myself I always stumble on some particular perception and never catch myself without one.",
  m("The self is nothing but a bundle of perceptions.",
    [("c1","claim","Every idea derives from a prior impression."),("c2","claim","Introspection finds only successive perceptions, never a continuing self."),
     ("o1","objection","We feel our identity intimately at every moment."),("r1","reply","Introspection always finds a particular perception and never a self without one.")],
    [("c1","thesis","supports"),("c2","thesis","supports"),("o1","thesis","attacks"),("r1","o1","attacks")])),
 ("Everything good is desired for the sake of some end, and the chain of ends cannot go on forever. The end desired for its own sake and for which everything else is desired is happiness. Happiness is the activity of the soul in accordance with virtue over a complete life. Some identify happiness with pleasure, honour or wealth. But pleasure is the life of grazing animals, honour depends on those who give it, and wealth is only useful for something else.",
  m("Happiness is the activity of the soul in accordance with virtue over a complete life.",
    [("c1","claim","Every good is sought for some end, and the chain of ends must stop."),("c2","claim","Happiness is the end desired for its own sake."),
     ("o1","objection","Happiness is pleasure, honour or wealth."),("r1","reply","Pleasure is fit for grazing animals, honour depends on others, and wealth is only a means.")],
    [("c1","c2","supports"),("c2","thesis","supports"),("o1","thesis","attacks"),("r1","o1","attacks")])),
 ("Man is born free, and everywhere he is in chains. Force does not create right, because obeying the stronger is prudence, not duty. Since no one has natural authority over others, legitimate authority can rest only on agreement. Thus the only legitimate state is one founded on a social contract in which each gives himself to the general will. One might object that people can consent to slavery. Yet renouncing one's freedom is renouncing one's humanity, so such a contract is void.",
  m("The only legitimate state is founded on a social contract under the general will.",
    [("c1","claim","Force does not create right; obeying the stronger is prudence, not duty."),("c2","claim","No one has natural authority over others, so authority rests on agreement."),
     ("o1","objection","People can consent to slavery."),("r1","reply","Renouncing freedom is renouncing humanity, so such a contract is void.")],
    [("c1","c2","supports"),("c2","thesis","supports"),("o1","c2","attacks"),("r1","o1","attacks")])),
 ("Suppose a runaway trolley will kill five people unless you divert it onto a side track, where it will kill one. Most people judge that diverting it is permissible. Yet most also judge that pushing a large man off a bridge to stop the trolley is wrong, though the numbers are the same. So the moral difference cannot lie in consequences alone; it must involve how harm is brought about. Some object that these intuitions are unreliable products of emotion. In reply, consistent intuitions across many cases are the data any moral theory must explain.",
  m("The moral difference between the trolley cases is not due to consequences alone.",
    [("c1","claim","Diverting the trolley to kill one instead of five seems permissible."),("c2","claim","Pushing a man off a bridge to save five seems wrong, with the same numbers."),
     ("o1","objection","These intuitions are unreliable products of emotion."),("r1","reply","Consistent intuitions across cases are data any moral theory must explain.")],
    [("c1","thesis","supports"),("c2","thesis","supports"),("o1","thesis","attacks"),("r1","o1","attacks")])),
]

out = Path(__file__).parent / "seed.jsonl"
with out.open("w") as f:
    for passage, amap in EXAMPLES:
        ArgumentMap.model_validate(amap)
        f.write(json.dumps({"passage": passage, "map": amap}, ensure_ascii=False) + "\n")
print(f"wrote {len(EXAMPLES)} validated examples to {out}")
