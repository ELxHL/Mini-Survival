import { PIXEL_ENEMY_FRAMES } from './pixelSprites';
import type { SpriteProject } from './spriteStudioStore';

/**
 * Default 10 custom sprites imported verbatim from the user's HTML sprite pack:
 * 3 heroes (pixel-art PNG), 3 towers (pixel-art PNG), and 4 enemies (vector SVG).
 */
export const DEFAULT_IMPORTED_SPRITES: readonly SpriteProject[] = [
  {
    "id": "hero_archer",
    "name": "Xạ thủ cung",
    "category": "character",
    "targetKey": "hero_archer",
    "fps": 6,
    "frames": [
      "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAMAAACdt4HsAAAAP1BMVEUAAABpalWEg3lSTSqhpppnkl17xI5kOySMbE4xTStUYioySx9SOSUcMR5qo1imlXEwLhhrTSvw8fCy2qBKMRtydDcLAAAAAXRSTlMAQObYZgAAA51JREFUWMPtVtuO2zoMNHWJbpQl2fr/bz1DOSebblPLxvaxMhAEiDkcDoeMluXfuXxI/Sxe0Q8J/AWAnyKQ/iHAYu7JaPC2sY933sr5W5Q9hahTUOZNB3+HhPecg13tSvZFq7hyMVqZUqiGuK4hhPjGgcxFhMUXXUOwJVK09guhXe8m5YzkRKV4u76cVPwU4UGFAlHIGho0j/gSipAfVrpAQS1mMxYI0gfvgeACSQe8NtJLO+2EJLOwQIiFPPLvnowi3bRG8hWNmSCQ3UEBHEJg8mbfjSFDmmiQNxG/7/vjz/HGGkTYEGMIOfp9L6WssBQf06Q0PXY5JxWgflpJEFJvCC8+pBg1HIC8DxSHs+/bnyk80L2ondOO2Uf78LDTuiIQzPcXwIkQkrzp1hweAAS4Wc5jR3FWxwKEMw0AAPkCdzkOvYspRddajBGkuLLoup/Fq5Dl1JozgkqMvXZ8WfEFh/P5ahoKEg2I3KNffWs6CYcQau0eDWJ7BrBYympUAQ4s4dG7JIQ0urtv20bNbicEFMqXToh3cm/sYvOtCh29jVOYz0qQzMNv8KLUIDp23QfAfiAwn3fA2IFjNtGhIt71OhiEJwDRuQbDSkQsIgCAm+uHotE8GVxYzmgD0tYXA6TPOR0Axl1YSbox4hEoCvQEITSm4QlwZadR1LW6BgM5kbDDChiPAbC36VbF6ogJ5FsbuaWW/gXgeUJAWQvTSvVutNAdAFx1EABPZRa/rjEdPq4D4ZipnhOhjcRqEo6hQfqckBf2r85hpLWQqIkkflK+xI9RrFJ6jAnx3kGSjnGiG/E5aV1lAcSGYUrHLJetT24Iig7+YtuUdUsS75t8CpTZZwSwyQ75Ep7qQFsIjGB8OIznBCAEHVcZoRQSRIhRvIDNWBMA8JhJBzHJWslCS0GWCUI6dIzkqrgSQNMhCnHMacgCoNEDOIg1SxMhaqfpEIQjhdwohICWaWwkUylLtc9n6P9tuyZoiDGQNdLHVhgq8HwN2BcSYaHW5x4QUbFSdec6A/hKoaizk1UkglS4kMdumlJ4w8p4n0EBoEEnQ122wp3LbuWG/S2yKp3ysmAgud25ZxLzU3cafxQ0RvsOBSDwIce4JSqGKvXyHVHiuKtflBWEGwALu+/Tyzx389tB/LeKDRo7m+i3Ej5IBnNcZaAUwwXfFxBaexEAt1JZ5781DahX+RP0+j0b+6sUFvXxRXfPzR8A+o02fDyf8v8HeuM3o1BmWakAAAAASUVORK5CYII="
    ],
    "useInGame": true,
    "updatedAt": 1798199788658
  },
  {
    "id": "hero_cannon",
    "name": "Pháo thủ",
    "category": "character",
    "targetKey": "hero_cannon",
    "fps": 6,
    "frames": [
      "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAMAAACdt4HsAAAAP1BMVEUAAACGf3uxqJqUdFdONilWRDZ0TyxqXVKTXSyljGXUnVFvSyxLKhs3KycmFxdnNyVgHxw4IxkvFxSKKx7NbSu2HaGOAAAAAXRSTlMAQObYZgAABSxJREFUWMPtV+124zgITSwQkgX69Ps/616cnZ7ZqdN4/q9O2zS2dbnABeTH4//1n/W8urZtf4Pw59OBmGMMz9sIf+wXTjnHsIftJgQI/PakiIQAgJiDyD2EbdtEvr5xiTEmyVJiEYl3w+AIwiLMpPBfJIdCDIR8j4QYM1dOqTEZkVOI1JRA4kYAQIBNMhsJd1MdpANMKCUl/kjgKc9nYHP2daqazQECJ4mUgPnZA9nEsMgqTIN/QgxbS/iQ1ZZ+dOHh2yUgZ9wKiJecsB9bV9rzWho/IjgAR0cgRfwKTLd8iPYUQi8q8YOon6cDLIWpFTKD/zHu257zvu8hE1H+nEEAMHHTmOIYio/gCPu+AYA/+mD/ruaB34N5EuKxHWvlY8WB3D5/yoR7wO4DnE9Hynsc2E9rHcex+nEAARH+gT/SDzcRRVgH5yOloQ1ZwP6jNfzRiVvv3dhgHQDNZQOAPcVEkNMCg9XXghzWpLSnt2XpBBoQ6CQAgBZ1duxeLyc0Rj01+c4LKNjUy8c47xny0wb7Bzzp7sSxWtzD8Np6GwTI3RguuJ1YKDadsN5O//cDktgzAlT4HYKM1s06PMjaEhM8mOoRWMl5BKghMSr7LYU8Vu+oQHgK+ojA0DGbgkIJp1NpnXfKO0FD8+dqarHNPqvL4Fw5Z1SHeoIIHeJNFDdJjXr3oK8+5pwDYSB0ZIHb0BcIuYumfV37IFSaAaDjuT5nrRoZugHzhN6i1CfFagb03t8AkGF79wTO2b0ncTx8f2qwrgBYVl8ULymgB7v9bUc7RgDqnN6RIL2iOhHY2dvRK7/iZFcxmHCgI4c75kDxFEC9ENOYNqYeCTcBAG7afFhdAAzrs6WYty2HyMGVDdujTaKq0OOCgVlnT4cXSvxWEhsPpD15zrcAmIy5CDFqpErIYDqjh9zEVDCwGm/fATrcjCRBULMbUq+F2sBI4arNWwIQZu/4jrts3+XExfD48HlOPlS5MLTswwWf6/DYTdeBCugxX6WhwdTAIw3dndlaAeNJowJlnsGfGHpDi+RLgIfRAAVvKwYaANAKAOxAZbgyTMDeQArapiuAB8JIvnWQd0dPP5KoCiG1hgQYul6WiYhi4lwCYLDaGDA7/Ad12ZJOUu9NSjotbNRhxMNEdKnGsyvCNAqRJgJS0FNgEEWFITEGY9x0J4kY0KULWIXV7WtUADTYRebRKjGqoalFPjwLvwliRltMMIbkeS+Zhh7g42kOQxl6f/JyFlYKUNkFQCgFLQHP1NHA3Zoz6Km9xhU6lKkP/zrJjxAXfWmDSIvNTRBGZ4CjAUGbCsfQcGPsroYKZSDXelWPTz8XdZwyXPPTfwcGQ8K4FRNryVtVZ9GT5WVjfKKn8eMJxU9vHK69FZJrAmNTjxMA+JVw4XG5srTzjEfeGs7uuJKcumarzqB1D94Px9ZzfIvB9dabj8QVzgieAKlDGJ8PSkAxNEQMENDHKec182utlAq8v7H/AWvIO84TmFLFD+pSz6WjVr4DIGiCw+a56Rzmm3f5Or1IbnkArWnHEdXr6SUQ/AufoCu7dVz2mm8rNcynF+PneXJFadg9gIcXNerA6q+Se8J7VOGwe28/OG1xI8/clz12OQacGm4BiJDglIfW8BsndMywF+M7UTyFI6nYF8CGS6hQvAhkkY9uPJlDwKsPSubXpeD9thsHjBv5fOT2d60MgFm/ME8p+qsMGsEnMSKEaEx+6Kvy+9WXHr0wnp8Aqh/33Oa3W5tsd14g/YXNyd6IN9Y/FkdVRKkKvZoAAAAASUVORK5CYII="
    ],
    "useInGame": true,
    "updatedAt": 1798199788659
  },
  {
    "id": "hero_mage",
    "name": "Pháp sư",
    "category": "character",
    "targetKey": "hero_mage",
    "fps": 6,
    "frames": [
      "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAMAAACdt4HsAAAAQlBMVEUAAABVWXD5+vpo1eJTV5lEO5ObnKHR1tdfmqMmIldfXF9Duc5sfnvAz8M6UJAsHS5OMy6NbFhqSza3kWKOYzZeOzLbrniYAAAAAXRSTlMAQObYZgAABEZJREFUWMPtV+GStCgMHAdECAohyvu/6nWiszd3dYtWfX+P3RqnLNN0Ok3ivF7/r4dr+rPwt/Pe/0G81zU/IzFNryn881ZA8Kz/0y1EmNzionNLjN/xFj7PCddxvNPgSPhwXySw/xkPgH+T+145v5ZIiF0JENt3/KwUkq0RhQWxESm4XCi4nwSihQMl1TQnGqiHrZV8NgT3vu5Gn30plgHQZh4QyKQJGERe3UWh4WYWocScZuRDv4vgHBV3rUj5BJj2/ShedlwOpTC5PALIHwYO+6qMoR3HQSLHjj/psMGWf/XC29HqsmHkuJLDg9NZAVu9H0dTTX5ncGmQ3ekFhMe/41XEPijByUDiScA1ZONR9ZpqrVzrTIaQ6tDLLnOLaoS8HiWngmDuLF3J985qo5mGx8G5o1GMkYhy0ed1995Qgl7l6GBSa0oDhA3qM1Hr0GIrBtCoyob4SnsDnao3f3fzpPJ1kgpDvt/BgzWFfmzbHlIDgDQFSAMzom/lLswwsq4ltLa1bd+Xre1L6+1QWWncFDbplel9raDhOyhsy7aDxIOeFFiQwg+A8gfCrl4G8H08sgBCO8OXJn1bduOgnkY9nyAwCy8GsDWCeOAAkNba/IzBi5j7lcGyU4J00uRo2pIetmX+ElE4qR1hJ3XyfVe2JYdcBNDO2PzXm/pYcLCfQIDzcokI4ti9c+9p9oEOWPpBCtD+BIjUVjoAgJNQyMNH5ZEMEOEUoKxCYB096wnZpeScy7MyrMt72XBlhCGYqVHDl1jyg1JWQsrYkUopCa4ioVVaw0lkXXSfRNfn0EgxDaA9rTtaO3o6zhFmW3pgJmFtRXKwxheKB0XraBhMdrnVsBsAd5uFhcq+5qslJvu8ZWDWqXCQkgYDWcvJAA2NKD1IAkoFSBdImzIX1FIBNTPBmGEOdwBTx2FAIYvFYTHZFwBAW063L0uTmJe3KxUA2AIAKCCzcpcEDkNQJ6Pw6M3EYuPFjlXXzlz8TRKh9w05YLLASnGtHKOyBwKK21XZu0r0DgYhKdlIkkjyamUBAHoucO9etqj75e2tiiCQiqzZiqpKKgMkMUZYWXCWUsWI05aEuQQvEfTQQXsCxCEAevsSZmy9rpxIpwnmNiZmOqejIpQhhdBp0yZK2LDolE5VKOZYKF2r3DQGbgESiIYXZQ4Pi85d5WBju+SxCkzen88qgDraYOxt42Lg53EdabaNkxHQghrSjwYp53ngpq3zbABWOy3nSfwT7qeUywggwMNzrdNkZ6DWy8pWw/M1Ca8wQzNBr5mstxw4hKzkcYzg5k8z8H5cR+rBTxdAZ9yYDgB0aZ8H8Po8bK6Nw6YPoLX1s39MhCZX/wYY1kBFOKmKev8UC+8N4PBDcRwPBt2K0ZFAvR7GUfyAPfgRqACi4VD+w0DTefaKYWV4BbhOC8fTDwAAn/7+1Od0sH7tSObD2448Uja0/wz/C1tnTMQwQBUqAAAAAElFTkSuQmCC"
    ],
    "useInGame": true,
    "updatedAt": 1798199788660
  },
  {
    "id": "tower_archer",
    "name": "Tháp Cung",
    "category": "tower",
    "targetKey": "tower_archer",
    "fps": 5,
    "frames": [
      "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAMAAACdt4HsAAAAP1BMVEUAAACwqaGYYkWBhH1va2CPh3duTjJJNClOTU0nZ0cnVTc6O0IeKiJigW8jiVERTTZTQThZRjMzJR02LSlXd4g+rEohAAAAAXRSTlMAQObYZgAAAwxJREFUWMPtV12T2yAMDEYgGYgNwv//t3aF0+tMH2ocv5a5STJ3s8vu6sO51+v/uTzuKcHin+H9Qs8IQuRnEijSM4IQ5SE+8qMQ1pRLeYD373XbnxAQ8PsThm3fVhB8nQLwCQT7+p3/QGnbTMG+52801C39EJT9i24AFgZGBt+5SHuLOqqQYyzlbkN7GGhphwm7XvpdCf6NAiiwA78OF7diMP9sKMtgXUvB5/W4AV+3LTVNHwl70TJqMbnfvCPUb0uxIQMrYxr4Oya8SdjORtg/J5c6A3VnuaqmQfEH37WNP/mLpgwUBkGMzSjSb4YuLCBwx+WGcwvOq3FrrD8OinbuXMXJdSnCshgHawdDGQqKKj4zs0DA5VgB7dwScaGBSkpFWVWT/UIcBboq5XISKLYpcmMDg8lIWIJz73e4JHAOuzhChKnmz9t4bc654yoEi3CJdnB1VMZb0g8JT+DDqMFJYLejnB8DzFnJHZfdWCNMUgMH5Le4nFbw07XanquX8+AXvLRRA0sinuKRZbcWmhknIyDWZgSW5QlXlRtLycEDIXWLAkq095w1Tz+nnX+32KhZEa0YvZcsmXsOfmaneLeIID+y3j3lSwdBNxnXnTweKNkIInIkMfNAwwHGCTwTEkxBoNisEBLawAPbO+PDHIELgaOYhQgi3NtNht0vM8+4GjFyEuUNCdH6adSwi0WQe51IUVoUg1qIgyCrjaJloHmminXUbywEaImwDgvWCDgzAl7VBhcz1EETlh8CWOlzBNQEcIwhCkFxEFiQlkGbIvDLpwsxTydBzsyDZI6gsozwcLrYZvvArRunxmFhIvMPio5Z6P1sI7YqzhD4AAKob2hCW602i4Ar8JiJGQvoZBFMQrEutoWWzxYwBTONVBuBgIW6aCMag2QiRghTS6UCRSBAD+ElyCijzRJmYXKnHJghCfhfA2MJCTI8cD5uLDU0E7CmwDycBuq9L2owQoiADguBe/UT8f1NETN8jBTrd1+3UYwjHNgi+f7t48AzBbBcPY//eRw9+6dryPjn+QXMDjQjwL+NxwAAAABJRU5ErkJggg=="
    ],
    "useInGame": true,
    "updatedAt": 1798199788661
  },
  {
    "id": "tower_cannon",
    "name": "Tháp Pháo",
    "category": "tower",
    "targetKey": "tower_cannon",
    "fps": 5,
    "frames": [
      "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAMAAACdt4HsAAAAPFBMVEUAAACenZtKS051c2uQj45ST0guLC1ra2qNh3ZJQzsdHiFrZFZDOzUuJBwkJCZkW01uVTqLeF0hHBoaGhopfVAFAAAAAXRSTlMAQObYZgAAA8dJREFUWMPtV2tT4zAMbGKk+KHIIf3///V25V6BuSHm8fUMA4WpVqv1Skpvt/9ndpb1d+EppeXl5/EpiW45/ZDEy+0llVqLyHr7AYk1p21pprsV37aUv80ig33rqrvK0Y+jy/fYr7fFVBUE9uM1H2V3A6kvh29LWnMBwF7swLFdzbYt5+1rAEsTLY0EjlcExym94at8JTqvWZhcVXJm/t30tCIFisg6U3NNyQTygfzrceTDTjuUp5TSe+lJWspXAGlJbkHgPIK9FuioUcQDI6flAqC3nLSy/PuJ+PNe7Ix4PQuUUaE3r4poKuLVd2P289zvFtHjhzoQtPoVQCp8h4hQ/vsdQAYJcXZIidqivEsNwKCUlFtPYUNo0PeTNkBLLEk3AlwxMAAk1KHS2iskox2JIuUALVfG13YBgHchFd8GCsfRpKCA3XB5Pf5LffXKj6sVpANIl5TlaI2egIUSaksMru6XGqwiJIwKhFAE6DhiFYZQd6/Xl3C7bZ22o5JkLBkjLY2akDoA0mS4JLhWbUC0uBCtg706FKh11tSrxhywAEBqq65DvUr+dd7RNL/xAgkBBH9mR/pal1l8luIooZIFAYTFI5TfoKDT0bbh6iX83I0GMo9YZvfgMQNYcV+4N6SHlhDUonjXv1KkKQPEYXiJGN6NVipO8ciBPv4CQGIJrZWhHf5g6fzSx5mpmMBaeit32kmdGtShYnTSdS/yLMwLG8EMsPO4Ox0AYcfpLSy8+TBR6dJH3Y/cATDVYIGHaIHRUUHl3XGdOnHh6JQBIW9WdH9AyGxRIyIMaPHLDDN2NOIYZ9NbWCSciE1GJtgE0QbP/Pg9EWFj7wuMlDjOCBUdMNhT0JmKW8HoJPkON3GMSzTA32vgy2sADkXlbEYNwjLsQX+0Aj11GZ/Jm4VTxyZv8+DpA78UIaWGeVLkMQrivDdBqCkXVkilJToHA21A2EcKPuq5AGBGJrXwgMZs9jeIx4srF3Xur86ODPbxw/1DGRerKTPKMUXwkMJ1GkyG9MMGPrryUxmxvzCHLFYxrhDLHU8lsc6eThym+gwAypne2UfFwstoTPjAnwAPBp/WgOvTAIhIbFjl6/pM74/p4p/7UOx0G9dIBDAxf68/AfxyJGAtWCgmHOkU87HTx1TAupjvthXTnGYyrmk+lYUTQok6XSuDhTqfisZtyGDA2ew+XYxvELGj7TETI3rayB9PiyayAcC1Pn2w+EeJNgAstkqVH3xuWiEdtzMBvvhB4V+I2M7fK/6jmPCm6/qLD46AsF9E80w/+v4BoXg4wrQcOhUAAAAASUVORK5CYII="
    ],
    "useInGame": true,
    "updatedAt": 1798199788662
  },
  {
    "id": "tower_mage",
    "name": "Tháp Phép",
    "category": "tower",
    "targetKey": "tower_mage",
    "fps": 6,
    "frames": [
      "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAMAAACdt4HsAAAAP1BMVEUAAAB9eHmb1NylmIzXzrOUjYl0kKCrsKqij3DIq29gq9ZaiqptwePHyrywp5SWel6HeHV0a3JkdZBZVWmIe4X26m+rAAAAAXRSTlMAQObYZgAAAmlJREFUWMPtlsu2JCkIRSNEBDNDFOX/v7UgqnrcV2vY7Vo5yMHZweMIXtf/5z9w7iv9HQAy4t/oCyUqh1rmyjdS+nzvu9b73tZXZgZ8UipU4+wCaqXs4pSe52k5nwBybsn1n+dJJ4Cr5lb868/n8xDJAcCLEN/386So5z6AK72AlJp05n19rzWl+H6CCn07gspeRIomJIGWR94F5OgCcRUC8i707SLm1z1cax/chfcBd8iZy6cM7X72u3BdqOXzOmGOA3UARilPekrBQ4D4MChUypzzDHCNRtIE1zoFqCIw6rH+QlTVtVa50vcI0HiwZ6AllZMuXrfqgCyDSzmaizhX75hFK6+jDLD31Tki6HqUAgMMjwCsjzFPADeCDBRAMzsCoCDrEBM7tSKIjOWfH2udrTdSXEbuZD9HAE9CsZUXcJQDUc7iBfwehoDqAJ9K8/s9AtALyLV7E9ayfQAoRAocgKM+0sCIIFw07QBwI74A8YlGtta2FRtMpJabTQOYJ0UEYEOchQA8gP0IMK4RIrRmeuKkxiiS/W0jYGoxGfcupI9TB8QZw179Zgz3QAAQCAS8OczNkdC9BC6PFMQUt2/DjewFxJpFzJcDBGBrJuDgNVkjBjPsvDsTaPTlLwPFaAJiX2uPwOQRfB1QYqjB+KP/eRLoD6NSPlNjK6jZP4ClP9SbV9+mP27MW6HvVA21/ngq3CCNfAYouws8hABEID9fcNkJjcx3K3sFhj+z/OW/Y0W/wUStuQ1tdBNfch1Nd6yoYAYk3sXwo/8x/2152f0Dv0+sJvciwv56bC7nKKKvxwP5n2rYv7TuF5UUJwU1R2fKAAAAAElFTkSuQmCC"
    ],
    "useInGame": true,
    "updatedAt": 1798199788663
  },
  {
    "id": "enemy_coral",
    "name": "Slime Đỏ",
    "category": "enemy",
    "targetKey": "enemy_coral",
    "fps": 6,
    "frames": PIXEL_ENEMY_FRAMES.coral,
    "useInGame": true,
    "updatedAt": 1798199788668
  },
  {
    "id": "enemy_amber",
    "name": "Goblin",
    "category": "enemy",
    "targetKey": "enemy_amber",
    "fps": 7,
    "frames": PIXEL_ENEMY_FRAMES.amber,
    "useInGame": true,
    "updatedAt": 1798199788669
  },
  {
    "id": "enemy_teal",
    "name": "Orc Giáp",
    "category": "enemy",
    "targetKey": "enemy_teal",
    "fps": 5,
    "frames": PIXEL_ENEMY_FRAMES.teal,
    "useInGame": true,
    "updatedAt": 1798199788670
  },
  {
    "id": "enemy_violet",
    "name": "Golem / Boss",
    "category": "enemy",
    "targetKey": "enemy_violet",
    "fps": 4,
    "frames": PIXEL_ENEMY_FRAMES.violet,
    "useInGame": true,
    "updatedAt": 1798199788671
  }
];
