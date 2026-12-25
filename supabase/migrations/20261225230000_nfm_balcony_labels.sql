-- NFM: podpisy „Balkon 2” i „Balkon 3” chowały się pod dolnymi rzędami – przenosimy je nad łuk miejsc.
update venues set layout = jsonb_set(jsonb_set(layout, '{levels,2,labels,0,y}', '790'), '{levels,3,labels,0,y}', '790')
 where slug = 'nfm-wroclaw';
