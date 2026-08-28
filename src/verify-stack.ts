import { g } from 'genshin-ts/runtime/core'

// 验证原型：显式栈搜索的四块基石（运行时日志按序输出，期望值见注释）
//   [1] 列表图变量原地写/读：modifyValueInList 是否共享可变（而非拷贝）
//   [2] 有界 for + break：循环上限与 break 语义
//   [3] 跨计时器 tick 持久：setTimeout 回调里 f.get/f.set 能否读回状态
//   [4] f.set 整表写回：函数式兜底是否可用

g.server({
  id: 1073741825,
  variables: {
    stack: [0n, 0n, 0n, 0n, 0n, 0n, 0n, 0n], // 固定容量 8 的 int 栈（SoA 并行数组的一列）
    top: 0n,
    ticks: 0n
  }
}).on('whenEntityIsCreated', (_evt, f) => {
  // [1] 原地写 + 读回（期望打印 111 / 222 / 2）
  f.modifyValueInList(f.get('stack'), 0n, 111n)
  f.modifyValueInList(f.get('stack'), 1n, 222n)
  f.set('top', 2n)
  print(str(f.getCorrespondingValueFromList(f.get('stack'), 0n)))
  print(str(f.getCorrespondingValueFromList(f.get('stack'), 1n)))
  print(str(f.get('top')))

  // [2] 有界 for + break（期望打印 3）
  let acc = 0n
  for (let i = 0n; i < 10n; i = i + 1n) {
    if (i === 3n) break
    acc = acc + 1n
  }
  print(str(acc))

  // [3] tick1 改状态（期望打印 2 / 111）
  setTimeout((_e1, f1) => {
    print(str(f1.get('top')))
    print(str(f1.getCorrespondingValueFromList(f1.get('stack'), 0n)))
    f1.modifyValueInList(f1.get('stack'), 2n, 333n)
    f1.set('top', 3n)
    f1.set('ticks', f1.get('ticks') + 1n)
  }, 1000)

  // [3] tick2 读 tick1 的改动（期望打印 3 / 333 / 1）
  setTimeout((_e2, f2) => {
    print(str(f2.get('top')))
    print(str(f2.getCorrespondingValueFromList(f2.get('stack'), 2n)))
    print(str(f2.get('ticks')))
  }, 2000)

  // [4] 函数式整表写回（期望打印 7）
  setTimeout((_e3, f3) => {
    f3.set('stack', list('int', [7n, 8n, 9n, 0n, 0n, 0n, 0n, 0n]))
    print(str(f3.getCorrespondingValueFromList(f3.get('stack'), 0n)))
  }, 3000)
})
