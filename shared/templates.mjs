// The templates drawn for Pointe: each picture's size, its text slots, its names, the words search finds it
// by, and an example joke per language (the gallery shows it, the editor's fields hint with it). The
// drawings are ours (tools/art.mjs writes public/templates/<id>.svg). The well-known pictures themselves
// are in originals.mjs.
//
// A slot is [x, y, width, height] in the picture's pixels, plus its kind:
//   classic   white with a black outline, upper case, Anton     caption   black on a light ground
//   label     a small white outlined name on somebody           note      handwriting on a sign or a board
//   sign      white on a road sign                          patch     black on white, over what the picture says

import { ORIGINALS } from './originals.mjs';

const t = (id, w, h, en, de, words, slots, exEn, exDe) => ({ id, w, h, name: { en, de }, words, slots: slots.map(([kind, x, y, sw, sh, turn = 0]) => ({ kind, x, y, w: sw, h: sh, turn })), example: { en: exEn, de: exDe } });

export const TEMPLATES = [
  t('no-yes', 1000, 1000, 'No, yes', 'Nein, ja', 'drake hotline reject approve prefer lieber ablehnen vorziehen goose gans',
    [['caption', 520, 30, 450, 440], ['caption', 520, 530, 450, 440]],
    ['Reading the manual', 'Pressing every button at once'], ['Die Anleitung lesen', 'Alle Knöpfe gleichzeitig drücken']),
  t('two-buttons', 1000, 1240, 'Two buttons', 'Zwei Knöpfe', 'sweating choice decision daily struggle entscheidung schwitzen qual der wahl',
    [['caption', 105, 60, 350, 150, -4], ['caption', 540, 60, 350, 150, 4], ['classic', 60, 1090, 880, 130]],
    ['Go to bed early', 'One more episode', 'Me, 1:47 am'], ['Früh ins Bett', 'Noch eine Folge', 'Ich, 1:47 Uhr']),
  t('looking-back', 1000, 700, 'Looking back', 'Der Blick zurück', 'distracted boyfriend jealous temptation abgelenkt freund versuchung eifersüchtig',
    [['label', 40, 520, 290, 140], ['label', 360, 540, 280, 130], ['label', 690, 520, 280, 140]],
    ['A new side project', 'Me', 'The 14 unfinished ones'], ['Ein neues Nebenprojekt', 'Ich', 'Die 14 angefangenen']),
  t('convince-me', 1000, 720, 'Convince me', 'Überzeug mich', 'change my mind table sign opinion tisch schild meinung capybara',
    [['note', 385, 452, 470, 190, -2]],
    ['Soup is just a warm smoothie. Convince me.'], ['Suppe ist nur ein warmer Smoothie. Überzeug mich.']),
  t('levels', 1000, 1400, 'Levels of genius', 'Stufen der Erleuchtung', 'expanding brain galaxy mind gehirn erleuchtung steigerung stufen',
    [['caption', 20, 20, 460, 310], ['caption', 20, 370, 460, 310], ['caption', 20, 720, 460, 310], ['caption', 20, 1070, 460, 310]],
    ['Writing a to-do list', 'Adding things already done', 'Ticking them off', 'Buying a nicer notebook instead'],
    ['Eine To-do-Liste schreiben', 'Erledigtes dazuschreiben', 'Es abhaken', 'Lieber ein schöneres Notizbuch kaufen']),
  t('all-good', 1000, 760, 'All good here', 'Alles gut hier', 'this is fine fire calm chaos sinking ruhe untergang pigeon taube wasser',
    [['classic', 40, 20, 920, 130], ['classic', 40, 620, 920, 120]],
    ['Friday, 4:55 pm', 'Just a tiny release'], ['Freitag, 16:55 Uhr', 'Nur ein ganz kleines Release']),
  t('meeting', 1000, 1300, 'Bad idea in the meeting', 'Falscher Vorschlag', 'boardroom suggestion window thrown out office besprechung fenster vorschlag büro',
    [['caption', 40, 25, 660, 120], ['label', 40, 560, 280, 105], ['label', 350, 560, 290, 105], ['label', 680, 560, 290, 105]],
    ['How do we save time?', 'More meetings', 'A new tool', 'Fewer meetings?'], ['Wie sparen wir Zeit?', 'Mehr Meetings', 'Ein neues Tool', 'Weniger Meetings?']),
  t('shout-calm', 1000, 660, 'Shouting at a bath', 'Geschrei am Badezuber', 'woman yelling at cat argument streit schreien ruhig capybara bath',
    [['caption', 20, 14, 465, 120], ['caption', 515, 14, 465, 120]],
    ['You said five minutes, an hour ago!', 'And in five minutes it will be true'], ['Du hast vor einer Stunde „fünf Minuten“ gesagt!', 'Und in fünf Minuten stimmt es auch']),
  t('handshake', 1000, 720, 'Agreed', 'Einig', 'epic handshake agreement together common handschlag gemeinsam einigkeit',
    [['label', 30, 440, 330, 150], ['label', 640, 440, 330, 150], ['classic', 250, 30, 500, 150]],
    ['Cats', 'Toddlers', 'Knocking things off tables'], ['Katzen', 'Kleinkinder', 'Sachen vom Tisch schubsen']),
  t('last-exit', 1000, 1000, 'The last exit', 'Die letzte Ausfahrt', 'left exit 12 off ramp car highway autobahn abfahrt schild auto',
    [['sign', 135, 88, 350, 180], ['sign', 515, 88, 350, 180], ['label', 560, 880, 410, 100]],
    ['Sleep', 'Look up how lighthouses work', 'My brain at 2 am'], ['Schlafen', 'Nachlesen, wie Leuchttürme gehen', 'Mein Kopf um 2 Uhr']),
  t('watering', 1000, 760, 'Watering the wrong plant', 'Die falsche Pflanze gießen', 'drowning high five priorities ignored neglect prioritäten vernachlässigt garten',
    [['label', 295, 480, 250, 110], ['label', 40, 610, 340, 120], ['label', 410, 610, 270, 120], ['label', 700, 610, 270, 120]],
    ['Me', 'Picking a colour scheme', 'The content', 'The deadline'], ['Ich', 'Die Farben aussuchen', 'Der Inhalt', 'Die Abgabe']),
  t('plain-fancy', 1000, 1000, 'Plain and fancy', 'Schlicht und vornehm', 'tuxedo winnie pooh classy elegant zylinder monokel vornehm cat katze',
    [['caption', 480, 30, 490, 440], ['caption', 480, 530, 490, 440]],
    ['Eating leftovers from the pot', 'A tasting menu, served in its original vessel'], ['Reste aus dem Topf essen', 'Ein Degustationsmenü im Originalgefäß']),
  t('then-now', 1000, 800, 'Then and now', 'Früher und heute', 'buff doge cheems strong weak stark schwach früher heute capybara',
    [['caption', 30, 20, 480, 90], ['caption', 550, 20, 420, 90], ['caption', 30, 660, 480, 120], ['caption', 550, 660, 420, 120]],
    ['Phones in 2003', 'Phones today', 'Fell down the stairs, broke the stairs', 'Saw a coin in my pocket and cracked'],
    ['Handys 2003', 'Handys heute', 'Treppe runtergefallen, Treppe kaputt', 'Münze in der Tasche, Display kaputt']),
  t('side-eye', 1000, 860, 'Side-eye', 'Der Seitenblick', 'monkey puppet awkward look away verlegen seitenblick unangenehm cat',
    [['classic', 40, 20, 920, 130], ['classic', 40, 715, 920, 125]],
    ['When they ask who ate the last one', 'And there is icing on your chin'], ['Wenn sie fragen, wer das letzte hatte', 'Und du hast noch Zuckerguss am Kinn']),
  t('still-waiting', 1000, 800, 'Still waiting', 'Ich warte noch', 'waiting skeleton forever bench cobweb warten ewig bank spinnweben pigeon taube',
    [['classic', 40, 20, 920, 120], ['classic', 40, 665, 920, 120]],
    ['Me, waiting for', '“I’ll call you right back”'], ['Ich warte noch auf', '„Ich ruf gleich zurück“']),
  t('shocked', 1000, 1100, 'Who saw that coming', 'Wer hätte das gedacht', 'surprised pikachu shocked face überrascht schock offener mund goose gans',
    [['caption', 40, 25, 920, 250]],
    ['Me: stays up until 3 am. Me at 7 am:'], ['Ich: bleibe bis 3 Uhr wach. Ich um 7 Uhr:']),
  t('fork', 1000, 900, 'The fork in the road', 'Die Weggabelung', 'dramatic crossroads two paths castle choice weggabelung schloss entscheidung wege',
    [['label', 15, 590, 320, 150], ['label', 665, 590, 320, 150], ['label', 330, 765, 340, 115]],
    ['Ask for directions', 'Walk confidently the wrong way', 'Dad'], ['Nach dem Weg fragen', 'Überzeugt in die falsche Richtung', 'Papa']),
  t('dominoes', 1000, 660, 'Dominoes', 'Dominosteine', 'domino effect chain small big cause kettenreaktion ursache wirkung klein groß',
    [['caption', 20, 250, 330, 200], ['caption', 550, 30, 420, 180]],
    ['“Let’s just move the sofa”', 'A whole new kitchen'], ['„Wir rücken nur kurz das Sofa“', 'Eine komplett neue Küche']),
  t('iceberg', 1000, 1300, 'The iceberg', 'Der Eisberg', 'iceberg tip hidden depth below eisberg spitze tiefe darunter',
    [['caption', 20, 185, 290, 170], ['label', 270, 560, 460, 130], ['label', 290, 780, 420, 130], ['label', 330, 1000, 340, 120]],
    ['“It’s a small change”', 'Three old systems', 'One file nobody dares open', 'Gerald wrote it. Gerald left.'],
    ['„Nur eine kleine Änderung“', 'Drei alte Systeme', 'Eine Datei, die keiner öffnen mag', 'Die ist von Gerd. Gerd ist weg.']),
  t('same-same', 1000, 720, 'It was you', 'Du warst das', 'spiderman pointing same identical blame gleich zeigen schuld pigeon taube',
    [['label', 30, 575, 290, 125], ['label', 355, 575, 290, 125], ['label', 680, 575, 290, 125]],
    ['Whoever cooked', 'Whoever ate last', 'Whoever has work tomorrow'], ['Wer gekocht hat', 'Wer zuletzt gegessen hat', 'Wer morgen früh raus muss']),
  t('the-plan', 1000, 1000, 'The plan', 'Der Plan', 'gru plan flipchart presentation realise realize tafel präsentation bemerkt goose gans',
    [['note', 268, 82, 205, 230], ['note', 768, 82, 205, 230], ['note', 268, 582, 205, 230], ['note', 768, 582, 205, 230]],
    ['Buy vegetables', 'Eat healthy', 'Find them in March', 'Find them in March'], ['Gemüse kaufen', 'Gesund essen', 'Im März wiederfinden', 'Im März wiederfinden']),
  t('small-win', 1000, 900, 'A small win', 'Kleiner Sieg', 'success kid victory fist hooray erfolg sieg faust gewonnen cat katze',
    [['classic', 40, 20, 920, 130], ['classic', 40, 755, 920, 125]],
    ['Plugged the USB in', 'On the first try'], ['USB-Stecker reingesteckt', 'Beim ersten Versuch']),
  t('wasnt-me', 1000, 800, 'It wasn’t me', 'Ich war’s nicht', 'disaster girl smirk guilty vase broken unschuldig schuldig grinsen kaputt cat katze',
    [['classic', 40, 20, 920, 120], ['classic', 40, 665, 920, 120]],
    ['It works on my machine', 'I changed nothing'], ['Bei mir läuft es', 'Ich hab nichts geändert']),
  t('bell-curve', 1000, 740, 'The bell curve', 'Die Glockenkurve', 'iq midwit normal distribution curve glockenkurve normalverteilung durchschnitt schlau',
    [['caption', 20, 320, 260, 140], ['caption', 230, 10, 540, 110], ['caption', 720, 320, 260, 140]],
    ['Just use a list', 'You need a system with tags, links and a graph', 'Just use a list'], ['Nimm eine Liste', 'Du brauchst ein System mit Tags, Links und Graph', 'Nimm eine Liste']),
  t('panic-calm', 1000, 1290, 'Panic, calm, panic', 'Panik, Ruhe, Panik', 'panik kalm panic stress relief erleichterung schreck capybara',
    [['caption', 20, 20, 500, 390], ['caption', 20, 450, 500, 390], ['caption', 20, 880, 500, 390]],
    ['You forgot your phone', 'It’s in your hand', 'So what is in your pocket?'], ['Du hast dein Handy vergessen', 'Es ist in deiner Hand', 'Und was ist in deiner Tasche?']),
];

export { ORIGINALS };
export const template = (id) => ORIGINALS.find((x) => x.id === id) ?? TEMPLATES.find((x) => x.id === id);
