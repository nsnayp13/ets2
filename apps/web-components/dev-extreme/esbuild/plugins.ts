import esbuild, { Plugin } from 'esbuild';
const fs = require('fs');

// Собрать плагин
const addAnonimousFn: Plugin = {
  name: 'hello-world-plugin',
  setup(build) {
    build.onStart(() => {
      // console.log('build started')
    })
  },
};

export default addAnonimousFn;


function buildAnonimousFn() {
  // Чтобы обернуть в анонимную функцию код чтобы не было ошибок при вызове нескольких компонентов на сайте
  // ( переписать из-за долгого времени из-за setTimeOut если убрать
  // то ошибка что нет такого файла
  // и выводиться в лог весь файл при запуске )

  // Ждем когда соберется файл main dist/ets-dex-table/browser/main.js
  setTimeout(function() {
    const mainFilePath = './dist/ets-dex-table/browser/main.js';
    let mainCode = fs.readFileSync(mainFilePath, 'utf8');
    mainCode = `(() => { ${ mainCode } })()`;

    // Запись измененного кода обратно в файл
    fs.writeFileSync(mainFilePath, mainCode);

    esbuild.build({
      entryPoints: [mainFilePath],
      bundle: true,
      // outfile: './dist/bundle.js', // Можно настроить выходные файлы со стилями
      // plugins: [addAnonimousFn], // Настроить и создать плагин
      minify: true,
    }).catch(() => process.exit(1));
  }, 80000)
}

buildAnonimousFn();


// настроить выходные файлы js и css со стилями без setTimeout

// esbuild.build({
//   entryPoints: [mainFilePath],
//   bundle: true,
//   // outfile: './dist/bundle.js', // Можно настроить выходные файлы со стилями
//   // plugins: [addAnonimousFn],
// }).catch(() => process.exit(1));


