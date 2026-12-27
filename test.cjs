const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const src = fs.readFileSync(__dirname + '/index.html','utf8').split('<script>')[1].split('</script>')[0];
const {parseCSV, csv, demo, kind, fields} = vm.runInNewContext(src.split('let batch=')[0]+';({parseCSV,csv,demo,kind,fields})');
const input = (txt) => parseCSV(fields.join(',')+'\n'+txt);
test('四类变化与两版正确率',()=>{
  const counts = [0,0,0,0];
  for(const r of demo)counts[kind(r)]++;
  assert.deepEqual(counts,[4,4,2,6]);
  assert.equal(demo.filter(r=>r[3]===r[2]).length,10);
  assert.equal(demo.filter(r=>r[4]===r[2]).length,10);
});
test('导入导出示例',()=>assert.deepEqual(parseCSV(csv([fields,...demo])),demo));
test('含换行、逗号和转义引号的 CSV',()=>{
 const r=input('A,"退货,\r\n""已经签收""",退换货,投诉,退换货');
 assert.equal(r[0][1],'退货,\n"已经签收"');
 assert.equal(kind(r[0]),1);
});
test('空预测算错，空标准分类拒收',()=>{
 assert.equal(kind(input('Q,发货了吗,物流,物流,')[0]),0);
 assert.equal(kind(input('Q,发货了吗,物流,,')[0]),2);
 assert.throws(()=>input('Q,发货了吗,,,'));
});
test('重复、截断、非法数据均拒收',()=>{
 for(const r of ['a,x,b,c,d\na,y,c,c,d','b,"x,b,c,d','a,x,b,c','a,x,b,c,d,e','a,"x"q,b,c,d','a,abc",d,g,h',''])assert.throws(()=>input(r));
 assert.throws(()=>parseCSV('a,b,c,d,e\nx,y,z,y,x'));
 assert.throws(()=>input('a,a,a,a,a\n'.repeat(20001)),/20,000/);
});
test('导出时将公式形的文本前置单引号',()=>{
 const raw=csv([['=1+1','+123','@test','-42','普通']]);
 assert.equal(raw,'\uFEFF"\'=1+1","\'+123","\'@test","\'-42","普通"');
});
