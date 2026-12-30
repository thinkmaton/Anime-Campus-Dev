"""Main entry for a single building and one LOD; scene lifetime belongs to main.py."""
from architecture import Architecture
from collision import proxies
from gate import gate
from teaching import classroom_wing, solid_facade


def build(b, lod):
    if lod not in range(4):
        raise ValueError('LOD must be in [0,3]')
    a = Architecture(b, lod)
    if b['kind'] == 'gate':
        gate(a)
    elif b['kind'] == 'gym':
        from waterside import gym
        gym(a)
    elif b['kind'] == 'arts':
        from waterside import arts
        arts(a)
    elif b['kind'] == 'waterside':
        from waterside import curved_wing
        curved_wing(a)
    elif b['id'] == 'laboratory':
        from laboratory import science_court
        science_court(a)
    elif b['kind'] == 'library':
        from library import library
        library(a)
    elif b['kind'] == 'reading':
        from study_details import reading_room
        reading_room(a)
    elif b['kind'] == 'westcourt':
        from westcourt import westcourt
        westcourt(a)
    elif b['kind'] == 'dorm':
        from dormitory import dormitory
        dormitory(a)
    elif b['id'] == 'canteen3':
        from third_dining import third_dining
        third_dining(a)
    elif b['kind'] == 'canteen':
        from dining import dining
        dining(a)
    elif b.get('academy'):
        from academy import academy
        academy(a)
    elif b['kind'] == 'teaching':
        classroom_wing(a)
    elif b['kind'] == 'planetarium':
        from planetarium import planetarium
        planetarium(a)
    elif b['kind'] == 'hall':
        from landmarks import memorial
        memorial(a)
    else:
        solid_facade(a, (min(b['windows']['width'], a.bay - .55), b['windows']['height']))
    if lod == 0:
        proxies(a)
    return a.finish()
