// NBA team IDs end in the team's index in this sequence, beginning with 37.
const clubs = [
  ['ATL','Atlanta Hawks','ae2136'], ['BOS','Boston Celtics','008159'],
  ['CLE','Cleveland Cavaliers','902349'], ['NOP','New Orleans Pelicans','294469'],
  ['CHI','Chicago Bulls','bc1640'], ['DAL','Dallas Mavericks','006eae'],
  ['DEN','Denver Nuggets','31558a'], ['GSW','Golden State Warriors','2155b0'],
  ['HOU','Houston Rockets','c12242'], ['LAC','LA Clippers','294b86'],
  ['LAL','Los Angeles Lakers','6332a3'], ['MIA','Miami Heat','b41d42'],
  ['MIL','Milwaukee Bucks','146643'], ['MIN','Minnesota Timberwolves','245e92'],
  ['BKN','Brooklyn Nets','434e61'], ['NYK','New York Knicks','1664b8'],
  ['ORL','Orlando Magic','1373ab'], ['IND','Indiana Pacers','235687'],
  ['PHI','Philadelphia 76ers','235bad'], ['PHX','Phoenix Suns','573788'],
  ['POR','Portland Trail Blazers','b42a37'], ['SAC','Sacramento Kings','673b9f'],
  ['SAS','San Antonio Spurs','465b6b'], ['OKC','Oklahoma City Thunder','007ac1'],
  ['TOR','Toronto Raptors','bb183f'], ['UTA','Utah Jazz','56489b'],
  ['MEM','Memphis Grizzlies','4f6799'], ['WAS','Washington Wizards','33547a'],
  ['DET','Detroit Pistons','2754a6'], ['CHA','Charlotte Hornets','007988']
]
export const teams = Object.fromEntries(clubs.map(([key,name,color], i) => [
  key, {name, color:'#' + color, id:1610612737 + i}
]))
