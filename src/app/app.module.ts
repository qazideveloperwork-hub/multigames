import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';
import { RouteReuseStrategy } from '@angular/router';
import { IonicModule, IonicRouteStrategy } from '@ionic/angular';

import { AppComponent } from './app.component';
import { MemoryMatchComponent } from './games/memory-match/memory-match.component';
import { SnakeComponent } from './games/snake/snake.component';
import { TicTacToeComponent } from './games/tic-tac-toe/tic-tac-toe.component';

@NgModule({
  declarations: [AppComponent, TicTacToeComponent, MemoryMatchComponent, SnakeComponent],
  imports: [BrowserModule, FormsModule, IonicModule.forRoot()],
  providers: [{ provide: RouteReuseStrategy, useClass: IonicRouteStrategy }],
  bootstrap: [AppComponent]
})
export class AppModule {}
