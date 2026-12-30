#!/usr/bin/env python3
"""Leest doolhof-bestanden van leerlingen: controleert de hash, toont doolhof, programma (tekst),
tijden en teller, en rekent het resultaat zelf opnieuw uit.

De leerlingnaam zit niet meer in het bestand: die wordt afgeleid uit de naam van de map
waarin het bestand staat (bijvoorbeeld inleveringen/Jan_Jansen/doolhof-level-3.json).

Gebruik:  python3 lees_doolhof.py bestand1.json [bestand2.json ...]
          python3 lees_doolhof.py --json bestand.json   (alles als JSON, handig als AI-invoer)
"""
import base64, hashlib, json, os, sys

HASH_SALT = 'doolhof-v2'          # moet gelijk zijn aan HASH_SALT in maze.html
DELTAS = [(-1, 0), (0, 1), (1, 0), (0, -1)]
DIRS = {'noord': 0, 'oost': 1, 'zuid': 2, 'west': 3}
MAX_ACTIONS, MAX_LOOP_CHECKS = 3000, 5000     # moeten gelijk zijn aan maze.html

# Welke sleutel in 'blocks' (maze.html, LEVELS) hoort bij welk Blockly-bloktype
BLOCK_KEY = {
    'maze_move_forward': 'vooruit', 'maze_turn_left': 'links', 'maze_turn_right': 'rechts',
    'maze_repeat_while': 'herhaal', 'maze_on_charger': 'oplader', 'maze_repeat_until_goal': 'herhaal', 'maze_repeat_until': 'herhaalTot',
    'maze_path_forward': 'padVooruit', 'maze_path_left': 'padLinks', 'maze_path_right': 'padRechts',
    'logic_negate': 'niet',
    'maze_repeat_times': 'herhaalKeer', 'maze_mem_set': 'geheugenZet', 'maze_mem_add': 'geheugenPlus',
    'maze_mem_sub': 'geheugenMin', 'maze_mem_get': 'geheugen',
}


class Stop(Exception): pass
class Limit(Exception): pass


def laad(pad):
    with open(pad, encoding='utf-8') as f:
        outer = json.load(f)
    if outer.get('format') != 'doolhof-programma' or outer.get('versie') != 2:
        raise ValueError('geen versie-2 doolhofbestand')
    data = outer['data']
    if hashlib.sha256((HASH_SALT + data).encode()).hexdigest() != outer.get('hash'):
        raise ValueError('HASH KLOPT NIET: bestand is aangepast of beschadigd')
    return json.loads(base64.b64decode(data).decode('utf-8'))


def simuleer(grid, start_dir, werkblad):
    """Voert het Blockly-werkblad uit, met dezelfde regels en limieten als de pagina."""
    rows, cols = len(grid), len(grid[0])
    r, c = next((r, c) for r in range(rows) for c in range(cols) if grid[r][c] == 2)
    st = dict(r=r, c=c, d=DIRS.get(start_dir, 1), steps=0, loops=0, goal=False, crashed=False)

    kruimels = {(y, x) for y in range(rows) for x in range(cols) if grid[y][x] == 4}
    def open_(r, c): return 0 <= r < rows and 0 <= c < cols and grid[r][c] != 0
    def sense(k):
        dr, dc = DELTAS[(st['d'] + k) % 4]
        return open_(st['r'] + dr, st['c'] + dc)
    def tick():
        st['steps'] += 1
        st['loops'] = 0                 # een actie zet de 'doet de lus niets?'-teller terug, zoals op de pagina
        if st['steps'] > MAX_ACTIONS: raise Limit()
    def loop_check():                   # elke lus-controle zonder actie telt mee
        st['loops'] += 1
        if st['loops'] > MAX_LOOP_CHECKS: raise Limit()

    def stmt(inp):                      # keten van blokken via 'next'
        b = (inp or {}).get('block')
        while b:
            run(b)
            b = (b.get('next') or {}).get('block')

    def cond(inp):
        b = (inp or {}).get('block')
        if not b: return False
        t = b['type']
        if t == 'maze_on_charger': return grid[st['r']][st['c']] == 3
        if t == 'maze_path_forward': return sense(0)
        if t == 'maze_path_left': return sense(3)
        if t == 'maze_path_right': return sense(1)
        if t == 'logic_negate': return not cond((b.get('inputs') or {}).get('BOOL'))
        return False

    mem = {}                            # de geheugens, allemaal 0 bij de start
    def getal(inp):                     # een ingeschoven geheugenblok gaat voor op het getal eronder
        b = (inp or {}).get('block') or (inp or {}).get('shadow')
        if not b: return 0
        if b['type'] == 'maze_mem_get': return mem.get(str(b['fields']['VAR']), 0)
        return float((b.get('fields') or {}).get('NUM', 0))

    def run(b):
        t, i = b['type'], b.get('inputs', {})
        if t == 'maze_move_forward':
            tick()
            dr, dc = DELTAS[st['d']]
            nr, nc = st['r'] + dr, st['c'] + dc
            if not open_(nr, nc):
                st['crashed'] = True
                raise Stop()
            st['r'], st['c'] = nr, nc
            kruimels.discard((nr, nc))
            if grid[nr][nc] == 3 and not kruimels: st['goal'] = True
        elif t == 'maze_turn_left': tick(); st['d'] = (st['d'] + 3) % 4
        elif t == 'maze_turn_right': tick(); st['d'] = (st['d'] + 1) % 4
        elif t == 'maze_mem_set': mem[str(b['fields']['VAR'])] = getal(i.get('VALUE'))
        elif t in ('maze_mem_add', 'maze_mem_sub'):
            k = str(b['fields']['VAR'])
            mem[k] = mem.get(k, 0) + (1 if t == 'maze_mem_add' else -1)
        elif t == 'maze_repeat_times':
            n = int(getal(i.get('TIMES')) // 1)     # aantal ligt vast bij het begin van de lus
            while n > 0:
                loop_check()
                if st['goal']: raise Stop()
                stmt(i.get('DO'))
                n -= 1
        elif t == 'maze_repeat_while':
            while True:
                loop_check()
                if st['goal']: raise Stop()
                if not cond(i.get('COND')): break
                stmt(i.get('DO'))
        elif t == 'maze_repeat_until_goal':
            while True:
                loop_check()
                if st['goal']: break
                stmt(i.get('DO'))
        elif t == 'maze_repeat_until':
            while True:
                loop_check()
                if st['goal']: raise Stop()   # bij het doel stopt het hele programma
                if cond(i.get('COND')): break
                stmt(i.get('DO'))
        elif t == 'controls_if':
            n = (b.get('extraState') or {}).get('elseIfCount', 0)
            for k in range(n + 1):
                if cond(i.get(f'IF{k}')):
                    stmt(i.get(f'DO{k}'))
                    return
            if (b.get('extraState') or {}).get('hasElse'):
                stmt(i.get('ELSE'))

    tops = sorted(werkblad.get('blocks', {}).get('blocks', []), key=lambda b: (b.get('y', 0), b.get('x', 0)))
    start = [b for b in tops if b['type'] == 'maze_start']
    if start: tops = start              # losse blokken doen niets; oudere bestanden hebben geen startblok
    status = 'ok'
    try:
        for b in tops:
            stmt({'block': b})
    except Stop: pass
    except Limit: status = 'limit'
    return dict(geslaagd=st['goal'], gebotst=st['crashed'], oneindigeLus=status == 'limit', stappen=st['steps'])


def alle_blokken(werkblad):
    """Alle blokken van het werkblad (ook geneste), als lijst van dicts."""
    uit = []
    def loop(b):
        while b:
            uit.append(b)
            for v in (b.get('inputs') or {}).values():
                loop(v.get('block'))
            b = (b.get('next') or {}).get('block')
    for top in werkblad.get('blocks', {}).get('blocks', []):
        loop(top)
    return [b for b in uit if b['type'] != 'maze_start']


def tel_blokken(werkblad):
    return len(alle_blokken(werkblad))


def niet_toegestaan(werkblad, toegestaan):
    """Blokken die dit level niet toestaat. toegestaan = lijst sleutels uit 'blocks', of None (alles)."""
    if toegestaan is None:
        return []
    ok = set(toegestaan)
    fout = []
    for b in alle_blokken(werkblad):
        t = b['type']
        if t == 'controls_if':
            if 'alsAndersAls' in ok: continue
            extra = b.get('extraState') or {}
            sleutel = 'alsAndersAls' if extra.get('elseIfCount') else ('alsAnders' if extra.get('hasElse') else 'als')
        else:
            sleutel = BLOCK_KEY.get(t)
        if sleutel not in ok:
            fout.append(sleutel or t)
    return sorted(set(fout))


def leerling_uit_pad(pad):
    return os.path.basename(os.path.dirname(os.path.abspath(pad)))


def beoordeel(pad):
    p = laad(pad)
    werkblad = p['programma']['werkblad']
    nieuw = simuleer(p['doolhof']['grid'], p['doolhof']['startDir'], werkblad)
    nieuw['blokken'] = tel_blokken(werkblad)
    mx = p['doolhof']['maxBlocks']
    nieuw['binnenBlokLimiet'] = mx is None or nieuw['blokken'] <= mx
    nieuw['nietToegestaneBlokken'] = niet_toegestaan(werkblad, p['doolhof'].get('toegestaneBlokken'))
    meegestuurd = p['resultaat']
    nieuw['komtOvereenMetBestand'] = (meegestuurd['geslaagd'] == nieuw['geslaagd'] and meegestuurd['blokken'] == nieuw['blokken'])
    return p, nieuw


def duur_tekst(sec):
    if sec is None: return 'onbekend'
    return f'{sec // 60} min {sec % 60} s'


if __name__ == '__main__':
    args = sys.argv[1:]
    als_json = '--json' in args
    paden = [a for a in args if a != '--json']
    if not paden:
        sys.exit(__doc__)
    for pad in paden:
        try:
            p, nieuw = beoordeel(pad)
        except Exception as e:
            print(f'== {pad}\n   FOUT: {e}\n')
            continue
        leerling = p.get('leerling') or leerling_uit_pad(pad)    # oude bestanden bevatten nog een naam
        u = p.get('uitvoeringen')                                # oude bestanden hebben dit niet
        if als_json:
            print(json.dumps(dict(bestand=pad, leerling=leerling, level=p['levelNaam'],
                                  doolhof=p['doolhof']['tekening'], startDir=p['doolhof']['startDir'],
                                  toegestaneBlokken=p['doolhof'].get('toegestaneBlokken'),
                                  programma=p['programma']['tekst'], uitvoeringen=u,
                                  resultaat_opnieuw_berekend=nieuw),
                             ensure_ascii=False, indent=2))
            continue
        print(f"== {pad}\n   Leerling (uit map): {leerling}   Level: {p['levelNaam']}   (geëxporteerd {p['tijdstip']})")
        print('   Doolhof (start kijkt naar ' + p['doolhof']['startDir'] + '):')
        for line in p['doolhof']['tekening']: print('     ' + line)
        print('   Programma:')
        for line in p['programma']['tekst'] or ['(leeg)']: print('     ' + line)
        print(f"   Opnieuw berekend: geslaagd={nieuw['geslaagd']} gebotst={nieuw['gebotst']} "
              f"oneindigeLus={nieuw['oneindigeLus']} stappen={nieuw['stappen']} "
              f"blokken={nieuw['blokken']}/{p['doolhof']['maxBlocks']}")
        if u:
            print('   Tijden en uitvoeringen:')
            print(f"     Eerste blok geplaatst: {u.get('eersteBlokLevel')}")
            print(f"     Einde: {u.get('eindtijdstip')} (bron: {u.get('eindtijdstipBron')})")
            print(f"     Duur sinds eerste blok: {duur_tekst(u.get('duurSindsEersteBlokSeconden'))}")
            print(f"     Eerste getelde uitvoering: {u.get('eersteUitvoeringLevel')}   "
                  f"(duur daarvanaf: {duur_tekst(u.get('duurLevelSeconden'))})")
            print(f"     Uitvoeringen in dit level: {u.get('ditLevel')}   "
                  f"Eerste gebruik in browser: {u.get('eersteGebruik')}   "
                  f"Wachttijd: {u.get('minimaleWachttijdSeconden')} s")
            if u.get('tellerBetrouwbaar') is False: print('   ! De teller in de browser was aangepast (tellerBetrouwbaar: false)')
        else:
            print('   (geen tijden/teller in dit bestand: oudere versie van de pagina)')
        if not nieuw['binnenBlokLimiet']: print('   ! Te veel blokken voor dit level')
        if nieuw['nietToegestaneBlokken']:
            print('   ! Gebruikt blokken die in dit level niet mogen: ' + ', '.join(nieuw['nietToegestaneBlokken']))
        if not nieuw['komtOvereenMetBestand']: print('   ! Resultaat in bestand wijkt af van de herberekening')
        print()
